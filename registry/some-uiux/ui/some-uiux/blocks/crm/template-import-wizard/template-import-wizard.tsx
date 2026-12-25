"use client";
/** @registry name="template-import-wizard" type="block" title="Import Wizard" description="A spreadsheet into the CRM, on its App Shell: upload, map columns, review problems and duplicates, set owners, confirm, then a real job with progress, a result with an error file, and an undo that tells you what it will do." */

/**
 * ImportWizardTemplate: a spreadsheet into the CRM, on the App Shell. Upload, Map columns, Review, Owners, Confirm,
 * then the job with its progress, result and undo. `CrmImportFlow` is the same wizard without the shell, for an app
 * that has its own; the CRM template opens it from Contacts. Everything is read from, and written through, an
 * `ImportAdapter`: the default one lives in memory.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Stepper } from "@/components/ui/some-uiux/stepper";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { ColumnMapper } from "../column-mapper/column-mapper";
import {
  CONTACT_FIELDS,
  DEFAULT_OWNER_PLAN,
  DEMO_MEMBERS,
  assignOwners,
  buildPlan,
  clusterRows,
  columnsOf,
  errorFile,
  ownerRows,
  planUnits,
  sampleFile,
  suggestMapping,
  unitsOf,
  validateRows,
  vietnameseCsv,
} from "../import-core";
import type {
  ColumnMapping,
  Decision,
  ExistingMatch,
  ImportAdapter,
  ImportPolicy,
  ImportResult,
  Member,
  OwnerPlan,
  Rec,
  ReadResult,
  Side,
  SourceColumn,
  TargetField,
  Table,
  ValueFixes,
} from "../import-core";
import { ImportJob, confirmSummary, type JobState } from "../import-job/import-job";
import { ImportReview } from "../import-review/import-review";
import { ImportUpload } from "../import-upload/import-upload";
import { OwnerRules } from "../owner-rules/owner-rules";
import { JOB_TITLE, STEPS, STEP_COPY, createDemoImportAdapter, importTag, importedLine, mappingBlocker, ownerSentence, rowsWord, type WizardSample } from "./template-import-wizard-utils";

export type { WizardSample } from "./template-import-wizard-utils";

export interface CrmImportFlowProps {
  /** Your backend: fields, members, findMatches, records, start, progress, result, cancel, previewUndo, undo. Default: one in memory. */
  adapter?: ImportAdapter;
  /** Who can own contacts. Default: the adapter's members (the demo team). */
  members?: Member[];
  /** What a contact has. Default: CONTACT_FIELDS. */
  fields?: TargetField[];
  /** "VN" and "vi" for Vietnamese numbers, encodings and synonyms. */
  country?: string;
  locale?: string;
  /** Load a built-in file on the first render. */
  sample?: WizardSample;
  /** Open on a later step (needs `sample`). Default 0. */
  defaultStep?: number;
  /** After an import and after an undo, to refresh your list. */
  onImported?: () => void;
  /** The contacts the job created, once its result is in. */
  onContactsAdded?: (records: Rec[]) => void | Promise<void>;
  /** The ids of the contacts an undo took away. */
  onContactsRemoved?: (ids: string[]) => void | Promise<void>;
  /** Open the contacts: with the result after the job (result.createdIds lists the new records), null after an undo. */
  onDone?: (result: ImportResult | null) => void;
  /** Cancel, before anything is written. Leave out to hide it. */
  onCancel?: () => void;
  /** Inside another page, as on the other templates: the shell has no landmark of its own (the wizard itself has none). */
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export interface ImportWizardTemplateProps extends CrmImportFlowProps {
  layout?: "page" | "fill";
}

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const NAV: SidebarNode[] = [
  { id: "contacts", label: "Contacts", href: "#/contacts", icon: glyph("M8 6a2.25 2.25 0 1 0 0-4.5A2.25 2.25 0 0 0 8 6zM3.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5") },
  { id: "deals", label: "Deals", href: "#/deals", icon: glyph("M2.5 2.5h4v8h-4zM9.5 2.5h4v5h-4z") },
  { id: "settings", label: "Settings", href: "#/settings", icon: glyph("M3 4.5h6M11.5 4.5H13M3 11.5h1.5M7 11.5h6M9 3v3M5 10v3") },
];

/** Everything the person has chosen about one file. A new read starts a new one. */
interface Session {
  table: Table;
  mapping: ColumnMapping[];
  /** Fields made while mapping. */
  created: TargetField[];
  fixes: ValueFixes;
  decisions: Record<string, Decision>;
  policy: ImportPolicy;
  picks: Record<number, string>;
  overrides: Record<number, Record<string, Side>>;
  ownerPlan: OwnerPlan;
}

interface Lookup {
  /** The keys it answered for. */
  keys: object;
  existing: ExistingMatch[];
  records: Record<string, Rec>;
}

type Region = { locale?: string; country?: string };

const vietnameseFile = () => new File([vietnameseCsv()], "danh-sach-khach-hang-hcm.csv", { type: "text/csv" });

function slugOf(header: string) {
  return header.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "field";
}

const footerHint = "text-[13px] font-medium text-amber-700 dark:text-amber-300";

export function CrmImportFlow({
  adapter: adapterProp,
  members: membersProp,
  fields: fieldsProp,
  country,
  locale,
  sample,
  defaultStep = 0,
  onImported,
  onContactsAdded,
  onContactsRemoved,
  onDone,
  onCancel,
  labelPrefix,
  className,
}: CrmImportFlowProps) {
  const adapter = useMemo(() => adapterProp ?? createDemoImportAdapter(), [adapterProp]);
  const prefix = labelPrefix ? `${labelPrefix} ` : "";

  /* The backend's fields and team, unless the props say who and what. */
  const [fromAdapter, setFromAdapter] = useState<{ fields?: TargetField[]; members?: Member[] }>({});
  const [setupError, setSetupError] = useState<string | undefined>();
  useEffect(() => {
    let alive = true;
    Promise.all([fieldsProp ? undefined : adapter.fields(), membersProp ? undefined : adapter.members()])
      .then(([f, m]) => alive && setFromAdapter({ fields: f, members: m }))
      .catch((e: unknown) => alive && setSetupError(e instanceof Error ? e.message : "The fields and the team could not be loaded."));
    return () => {
      alive = false;
    };
  }, [adapter, fieldsProp, membersProp]);
  const baseFields = fieldsProp ?? fromAdapter.fields ?? CONTACT_FIELDS;
  const members = membersProp ?? fromAdapter.members ?? DEMO_MEMBERS;
  const fieldsRef = useRef(baseFields);

  /* The file: a sample is read as if it was dropped; the Vietnamese one reads as Vietnamese. */
  const regionFor = useCallback((kind: WizardSample | undefined): Region => (kind === "vietnamese" ? { locale: locale ?? "vi", country: country ?? "VN" } : { locale, country }), [locale, country]);
  const [region, setRegion] = useState<Region>(() => regionFor(sample));
  const regionRef = useRef(region);
  // Read by onRead, which can follow the commit that picked the file straight away.
  useLayoutEffect(() => {
    fieldsRef.current = baseFields;
    regionRef.current = region;
  });
  const [files] = useState(() => ({ tradeShow: sampleFile("tradeShow"), vietnamese: vietnameseFile() }));
  const [source, setSource] = useState<File | undefined>(sample ? files[sample] : undefined);
  const [fileName, setFileName] = useState(sample ? files[sample].name : "");
  const [session, setSession] = useState<Session | null>(null);
  const [unreadable, setUnreadable] = useState(false);

  const [step, setStep] = useState(Math.min(Math.max(Math.trunc(defaultStep) || 0, 0), STEPS.length - 1));
  const [jobState, setJobState] = useState<JobState>("confirm");
  const [result, setResult] = useState<ImportResult | null>(null);
  const resultRef = useRef<ImportResult | null>(null);
  const [undone, setUndone] = useState(false);
  const [listError, setListError] = useState<string | undefined>();

  const patch = useCallback((p: Partial<Session>) => setSession((s) => (s ? { ...s, ...p } : s)), []);

  const onRead = useCallback((read: ReadResult, file: File) => {
    setFileName(file.name);
    if (read.status !== "ok") {
      setSession(null);
      setUnreadable(true);
      return;
    }
    setUnreadable(false);
    const mapping = suggestMapping(columnsOf(read.table), fieldsRef.current, regionRef.current);
    setSession({ table: read.table, mapping, created: [], fixes: {}, decisions: {}, policy: "fill-empty", picks: {}, overrides: {}, ownerPlan: DEFAULT_OWNER_PLAN });
  }, []);

  const pickSample = (kind: WizardSample) => {
    setRegion(regionFor(kind));
    setSource(files[kind]);
  };

  const table = session?.table;
  const allFields = useMemo(() => [...baseFields, ...(session?.created ?? []).filter((c) => !baseFields.some((f) => f.key === c.key))], [baseFields, session?.created]);
  const columns = useMemo<SourceColumn[]>(() => (table ? columnsOf(table) : []), [table]);

  /* The pipeline, one step per derived value. Nothing is computed before the step that needs it. */
  const validated = useMemo(
    () => (session && step >= 1 ? validateRows(session.table, session.mapping, allFields, { ...region, fixes: session.fixes }) : null),
    [session, step, allFields, region],
  );
  const grouped = useMemo(() => (validated ? clusterRows(validated.rows) : null), [validated]);
  const decisions = session?.decisions;
  const units = useMemo(() => (validated && grouped ? unitsOf({ validated, clusters: grouped.clusters, possible: grouped.possible, decisions }) : null), [validated, grouped, decisions]);

  /* Which of the file's contacts are already there. It asks again whenever the contacts the file makes change. */
  const [lookup, setLookup] = useState<Lookup | undefined>();
  const [lookupError, setLookupError] = useState<string | undefined>();
  const [attempt, setAttempt] = useState(0);
  const unitKeys = useMemo(() => (units && step >= 2 ? { list: units.map((u) => ({ line: u.line, email: u.values.email, phone: u.values.phone, code: u.values.code })) } : null), [units, step]);
  useEffect(() => {
    if (!unitKeys) return;
    const abort = new AbortController();
    adapter
      .findMatches(unitKeys.list, abort.signal)
      .then(async (existing) => {
        const records = await adapter.records([...new Set(existing.flatMap((m) => m.recordIds))], abort.signal);
        if (abort.signal.aborted) return;
        setLookupError(undefined);
        setLookup({ keys: unitKeys, existing, records });
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setLookupError(e instanceof Error ? e.message : "The lookup failed.");
      });
    return () => abort.abort();
  }, [adapter, unitKeys, attempt]);
  const ready = !!unitKeys && lookup?.keys === unitKeys && !lookupError;

  // The tag carries today's date, which follows the visitor's clock: it is read after mount so the server render
  // matches, and the plan waits for it.
  const [tag, setTag] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setTag(importTag());
  }, []);
  const planInput = useMemo(
    () =>
      session && validated && grouped && tag
        ? { validated, fields: allFields, clusters: grouped.clusters, possible: grouped.possible, decisions: session.decisions, existing: lookup?.existing, records: lookup?.records, policy: session.policy, picks: session.picks, overrides: session.overrides, tag }
        : null,
    [session, validated, grouped, allFields, lookup, tag],
  );
  const planned = useMemo(() => (planInput && step >= 3 ? planUnits(planInput) : null), [planInput, step]);
  const owners = useMemo(() => (planned && session ? assignOwners(ownerRows(planned), session.ownerPlan, members) : null), [planned, session, members]);
  const plan = useMemo(() => (planInput && owners && step >= 3 ? buildPlan({ ...planInput, owners }) : null), [planInput, owners, step]);
  // The numbers of the footer on Review: the same plan, the owners do not change them.
  const reviewPlan = useMemo(() => (planInput && step === 2 ? buildPlan(planInput) : null), [planInput, step]);

  /* The page header, the stepper and the live region follow the step; focus lands on the heading. */
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const [announce, setAnnounce] = useState("");
  const job = step === 4 ? jobState : "confirm";
  const copy = STEP_COPY[step];
  const title = step === 4 ? JOB_TITLE[job] : copy.title;
  const hint = step === 0 ? copy.hint : job === "confirm" ? `${fileName} · ${copy.hint}` : fileName;
  useEffect(() => {
    // Only a change of step moves focus (not the first render, which Strict Mode runs twice).
    if (shownStep.current === step) return;
    shownStep.current = step;
    heading.current?.focus();
    setAnnounce(`Step ${step + 1} of ${STEPS.length}: ${STEP_COPY[step].title}`);
  }, [step]);

  const go = (n: number) => setStep(Math.min(Math.max(n, 0), STEPS.length - 1));
  // Once the job is running nothing goes back: the stepper is all done and its steps stop being buttons.
  const locked = step === 4 && job !== "confirm";

  /* What the job reports back to the app. */
  const finished = (r: ImportResult) => {
    setResult(r);
    resultRef.current = r;
    setUndone(false);
    onImported?.();
    if (r.createdIds.length === 0 || !onContactsAdded) return;
    adapter
      .records(r.createdIds)
      .then((recs) => onContactsAdded(r.createdIds.flatMap((id) => (recs[id] ? [recs[id]] : []))))
      .catch((e: unknown) => setListError(e instanceof Error ? e.message : "The new contacts could not be loaded."));
  };
  const reverted = () => {
    setUndone(true);
    onImported?.();
    const made = resultRef.current?.createdIds;
    if (!made?.length || !onContactsRemoved) return;
    adapter
      .records(made)
      .then((left) => onContactsRemoved(made.filter((id) => !left[id])))
      .catch((e: unknown) => setListError(e instanceof Error ? e.message : "The list could not be refreshed."));
  };

  /* The footer: a summary on the left, the way on and the way back on the right. */
  let note: ReactNode = null;
  let hintLine: ReactNode = null;
  let next: { label: string; disabled: boolean; onClick: () => void } | null = null;
  if (step === 0) {
    note = table ? `${rowsWord(table.rows.length)} · ${table.columns.length} ${table.columns.length === 1 ? "column" : "columns"}` : null;
    hintLine = table ? null : <span className={footerHint}>{unreadable ? "Choose another file" : "Drop a file first"}</span>;
    next = { label: "Map columns", disabled: !table, onClick: () => go(1) };
  } else if (step === 1 && session && table) {
    const blocker = mappingBlocker(session.mapping, allFields);
    note = importedLine(session.mapping);
    hintLine = blocker ? <span className={footerHint}>{blocker}</span> : null;
    next = { label: `Review ${rowsWord(table.rows.length)}`, disabled: !!blocker, onClick: () => go(2) };
  } else if (step === 2 || step === 3) {
    const shown = step === 2 ? reviewPlan : plan;
    note = !ready ? (lookupError ? "The lookup of your contacts failed." : "Looking for contacts that are already there…") : shown ? confirmSummary(shown) : null;
    next = { label: step === 2 ? "Owners" : "Confirm", disabled: !ready || !shown, onClick: () => go(step + 1) };
  }

  const waiting = step >= 1 && !table;
  const steps = useMemo(() => STEPS.map((s) => ({ id: s, title: s })), []);

  return (
    <div className={cn("@container mx-auto flex w-full max-w-[62rem] flex-col gap-6 p-5 sm:p-6 sm:pt-[23px]", className)}>
      <header className="mb-[7px] flex flex-col gap-0.5">
        <h1 ref={heading} tabIndex={-1} className="text-[18.5px] leading-8 font-semibold tracking-[-0.01em] outline-none">
          {title}
        </h1>
        <p className="max-w-xl text-[13.5px] leading-6 text-muted-foreground">{hint}</p>
      </header>
      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>

      <Stepper size="sm" steps={steps} current={locked ? STEPS.length : step} onStepClick={locked ? undefined : go} aria-label={`${prefix}Import steps`} />

      {setupError && (
        <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
          {setupError}
        </p>
      )}

      {/* The upload step stays mounted, so Back finds the file, its encoding and its menus as they were. */}
      <div hidden={step !== 0} className="[&_[data-slot=head]]:pt-2 [&_[data-slot=opts]]:pt-3.5 [&_[data-slot=opts-row]]:gap-x-3.5 [&_[data-slot=opt]:first-child>span]:w-[240px] [&_tbody_td]:py-2 [&_[data-slot=opt]]:gap-3 [&>div]:text-[13px] [&>div>button[aria-describedby]]:gap-2.5 [&>div>button[aria-describedby]]:py-7 [&_.mt-3\.5]:mt-3 [&>div>button[aria-describedby]]:rounded-xl [&>div>button[aria-describedby]]:border-[color-mix(in_srgb,var(--foreground)_20%,transparent)] [&>div>button[aria-describedby]]:bg-[color-mix(in_srgb,var(--muted)_30%,var(--background))] [&>div>button[aria-describedby]>span:last-child]:text-[12px]">
        <ImportUpload
          source={source}
          locale={region.locale}
          onRead={onRead}
          onClear={() => {
            setSource(undefined);
            setSession(null);
            setUnreadable(false);
            setFileName("");
          }}
          sample={
            <>
              No file at hand? Try{" "}
              <Button variant="quiet" size="sm" className="px-[4.5px]" onClick={() => pickSample("tradeShow")}>
                trade-show leads
              </Button>{" "}
              or{" "}
              <Button variant="quiet" size="sm" className="px-[4.5px]" onClick={() => pickSample("vietnamese")}>
                a Vietnamese customer list
              </Button>
            </>
          }
        />
      </div>

      {waiting && (
        <p role="status" className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
          <Spinner className="size-4" label="" /> Reading {fileName || "the file"}…
        </p>
      )}

      {step === 1 && session && table && (
        <ColumnMapper
          columns={columns}
          fields={allFields}
          value={session.mapping}
          onChange={(mapping) => patch({ mapping })}
          country={region.country}
          phoneFixes={validated?.phoneFixes}
          onCreateField={(column) => {
            const taken = new Set(allFields.map((f) => f.key));
            const base = `custom_${slugOf(column.header)}`;
            let key = base;
            for (let i = 2; taken.has(key); i++) key = `${base}_${i}`;
            const field: TargetField = { key, label: column.header, type: "text", custom: true };
            patch({ created: [...session.created, field] });
            return field;
          }}
        />
      )}

      {step === 2 && session && validated && grouped && (
        <ImportReview
          validated={validated}
          fixes={session.fixes}
          onFix={(key, value) => {
            const fixes = { ...session.fixes };
            if (value === undefined) delete fixes[key];
            else fixes[key] = value;
            patch({ fixes });
          }}
          clusters={grouped.clusters}
          possible={grouped.possible}
          decisions={session.decisions}
          onDecide={(id, d) => patch({ decisions: { ...session.decisions, [id]: d } })}
          existing={lookup?.existing}
          records={lookup?.records}
          policy={session.policy}
          onPolicyChange={(policy) => patch({ policy })}
          picks={session.picks}
          onPick={(line, id) => patch({ picks: { ...session.picks, [line]: id } })}
          overrides={session.overrides}
          onOverride={(line, field, side) => patch({ overrides: { ...session.overrides, [line]: { ...session.overrides[line], [field]: side } } })}
          checking={lookup === undefined && !lookupError}
          checkError={lookupError}
          onRetry={() => (setLookupError(undefined), setAttempt((n) => n + 1))}
          country={region.country}
          fields={allFields}
        />
      )}

      {step === 3 && session && validated && planned && owners && (
        <OwnerRules
          members={members}
          plan={session.ownerPlan}
          onPlanChange={(ownerPlan) => patch({ ownerPlan })}
          result={owners}
          hasOwnerColumn={allFields.some((f) => f.type === "owner" && validated.mapped[f.key] !== undefined)}
          updating={planned.filter((p) => p.action === "update").length}
          byField={allFields
            .filter((f) => f.type === "select" && validated.mapped[f.key] !== undefined)
            .map((f) => {
              const counts = new Map<string, number>();
              for (const r of ownerRows(planned)) if (r.values[f.key]) counts.set(r.values[f.key], (counts.get(r.values[f.key]) ?? 0) + 1);
              return { key: f.key, label: f.label, values: [...counts].map(([value, count]) => ({ value, count })) };
            })}
        />
      )}

      {step === 4 && session && plan && ready && (
        <ImportJob
          key={fileName}
          adapter={adapter}
          plan={plan}
          source={fileName}
          title={false}
          details={[ownerSentence(session.ownerPlan, members, allFields)]}
          errorFile={(rows) => errorFile(session.table, rows)}
          onStateChange={setJobState}
          onResult={finished}
          onUndone={reverted}
          onOpen={onDone ? () => onDone(undone ? null : result) : undefined}
        />
      )}
      {step >= 3 && !ready && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px]">
          {lookupError ? (
            <>
              <p role="alert" className="text-red-700 dark:text-red-300">
                {lookupError}
              </p>
              <Button variant="secondary" size="sm" onClick={() => (setLookupError(undefined), setAttempt((n) => n + 1))}>
                Try again
              </Button>
            </>
          ) : (
            <p role="status" className="flex items-center gap-2 text-muted-foreground">
              <Spinner className="size-4" label="" /> Looking for contacts that are already there…
            </p>
          )}
        </div>
      )}
      {listError && (
        <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
          {listError}
        </p>
      )}

      {step < 4 && (
        <footer className="-mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t pt-4">
          <p className="min-w-0 text-[13px] text-muted-foreground">{note}</p>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {hintLine}
            {onCancel && (
              <Button variant="quiet" onClick={onCancel}>
                Cancel
              </Button>
            )}
            {step > 0 && (
              <Button variant="secondary" onClick={() => go(step - 1)}>
                Back
              </Button>
            )}
            {next && (
              <Button variant={next.disabled ? "secondary" : "primary"} disabled={next.disabled} onClick={next.onClick}>
                {next.label}
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

/** The wizard on the App Shell of the CRM: Contacts, Deals and Settings in the sidebar, the import as the page. */
export function ImportWizardTemplate({ layout = "page", embedded, labelPrefix, className, ...flow }: ImportWizardTemplateProps) {
  const fill = layout === "fill";
  return (
    <div className={cn("@container", fill && "h-full", className)} onClickCapture={(e) => (e.target as Element).closest?.("a[href]") && e.preventDefault()}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        mobileBelow={embedded ? 100_000 : undefined}
        workspaces={[{ id: "fieldnotes", name: "Fieldnotes Sales", description: "Team · 5 members" }]}
        workspace="fieldnotes"
        nav={NAV}
        active="contacts"
        breadcrumb={[{ label: "Fieldnotes Sales", href: "#/contacts" }, { label: "Contacts", href: "#/contacts" }, { label: "Import" }]}
        search={embedded ? undefined : { onOpen: () => {} }}
        actions={
          embedded ? (
            <button type="button" aria-label="Search" className="grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                <path d="M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM14.5 14.5l-3.6-3.6" />
              </svg>
            </button>
          ) : undefined
        }
        user={<UserMenu user={{ name: "Noor Haddad", email: "noor@fieldnotes.example" }} items={[{ id: "profile", label: "Profile" }]} onSignOut={() => {}} sheet="never" />}
      >
        <CrmImportFlow {...flow} embedded={embedded} labelPrefix={labelPrefix} />
      </AppShell>
    </div>
  );
}

export default ImportWizardTemplate;
