"use client";
/** @flow slug="import-contacts" */

/**
 * Import contacts: Import Upload reads the file in the browser, Column Mapper puts each column on a field, Import Review
 * settles problems, duplicates inside the file and contacts already there, Owner Rules gives every row an owner, and
 * Import Job confirms, writes, reports and undoes. Everything is read from and written through your `ImportAdapter`
 * (import-core has a working one in memory): `findMatches` and `records` for the review, `start`, `progress`, `result`,
 * `cancel`, `previewUndo` and `undo` for the job. The other callbacks only tell you what the person chose.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/import-contacts
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Stepper } from "@/components/ui/some-uiux/stepper";
import { ImportUpload } from "@/components/ui/some-uiux/blocks/crm/import-upload/import-upload";
import { ColumnMapper } from "@/components/ui/some-uiux/blocks/crm/column-mapper/column-mapper";
import { ImportReview } from "@/components/ui/some-uiux/blocks/crm/import-review/import-review";
import { OwnerRules } from "@/components/ui/some-uiux/blocks/crm/owner-rules/owner-rules";
import { ImportJob, confirmSummary, type JobState } from "@/components/ui/some-uiux/blocks/crm/import-job/import-job";
import { CONTACT_FIELDS, DEFAULT_OWNER_PLAN, assignOwners, buildPlan, clusterRows, columnsOf, errorFile, ownerRows, planUnits, suggestMapping, unitsOf, validateRows } from "@/components/ui/some-uiux/blocks/crm/import-core";
import type {
  ColumnMapping,
  Decision,
  ExistingMatch,
  ImportAdapter,
  ImportLimits,
  ImportPolicy,
  ImportResult,
  Member,
  OwnerPlan,
  ReadOptions,
  ReadResult,
  Rec,
  Side,
  SourceColumn,
  Table,
  TargetField,
  UndoReport,
  ValueFixes,
} from "@/components/ui/some-uiux/blocks/crm/import-core";
import { JOB_TITLE, STEPS, STEP_COPY, importTag, importedLine, mappingBlocker, ownerSentence, rowsWord } from "@/components/ui/some-uiux/blocks/crm/template-import-wizard/template-import-wizard-utils";

export type ImportContactsStage = "upload" | "map-columns" | "review" | "owners" | "import";

const STAGES: ImportContactsStage[] = ["upload", "map-columns", "review", "owners", "import"];

export interface ImportContactsFlowProps {
  /** Your backend: fields, members, findMatches, records, start, progress, result, and optionally cancel, previewUndo, undo. */
  adapter: ImportAdapter;
  /** A file to read as if it was dropped, such as a sample. Changing it reads the new one; undefined empties the drop zone. */
  source?: File;
  /** "vi" tries the Vietnamese encodings and synonyms first. */
  locale?: string;
  /** "VN" reads local phone numbers as Vietnamese. */
  country?: string;
  /** Largest file and row count read in the browser. Default 50 MB, 200,000 rows. */
  limits?: ImportLimits;
  /** What a contact has. Default: the adapter's fields. */
  fields?: TargetField[];
  /** Who can own contacts. Default: the adapter's members. */
  members?: Member[];
  /** A line under the empty drop zone, such as links to sample files. */
  sample?: ReactNode;
  /** Every read of the file: the first and each reread from the encoding, separator and header menus. */
  onRead?: (read: ReadResult, file: File, opts: ReadOptions) => void;
  /** The file was removed with its X. Clear `source` if you passed one. */
  onClear?: () => void;
  /** The mapping after each change. It starts from suggestMapping on every new file. */
  onMappingChange?: (mapping: ColumnMapping[]) => void;
  /** Offers Create a field on a column: return the field to make. Leave out when people may not create fields. */
  onCreateField?: (column: SourceColumn) => TargetField;
  /** A fix for every row with that field and value; null skips those rows; undefined clears the fix. */
  onFix?: (key: string, value: string | null | undefined) => void;
  /** Combine or Keep apart on a group of rows that look like the same person. */
  onDecide?: (clusterId: string, decision: Decision) => void;
  /** What happens to contacts already there. Starts at `defaultPolicy`. */
  onPolicyChange?: (policy: ImportPolicy) => void;
  defaultPolicy?: ImportPolicy;
  /** How owners are set. Starts at `defaultOwnerPlan`. */
  onPlanChange?: (plan: OwnerPlan) => void;
  defaultOwnerPlan?: OwnerPlan;
  /** The job's outcome, once it is in. `createdIds` lists the new contacts. */
  onResult?: (result: ImportResult) => void;
  /** An undo finished: what it removed, put back and kept. */
  onUndone?: (report: UndoReport) => void;
  /** Shows Open the contacts on the result (with it) and Back to the contacts after an undo (with null). */
  onDone?: (result: ImportResult | null) => void;
  /** Shows Cancel in the footer, before anything is written. */
  onCancel?: () => void;
  /** Controlled stage. Leave it out and the flow keeps its own. A later stage waits for the file to be read. */
  stage?: ImportContactsStage;
  defaultStage?: ImportContactsStage;
  onStageChange?: (stage: ImportContactsStage) => void;
  className?: string;
}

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

const footerHint = "text-[13px] font-medium text-amber-700 dark:text-amber-300";

/** Upload, map, review, owners, import: a spreadsheet into your contacts with an undo. */
export function ImportContactsFlow({
  adapter,
  source,
  locale,
  country,
  limits,
  fields: fieldsProp,
  members: membersProp,
  sample,
  onRead,
  onClear,
  onMappingChange,
  onCreateField,
  onFix,
  onDecide,
  onPolicyChange,
  defaultPolicy = "fill-empty",
  onPlanChange,
  defaultOwnerPlan = DEFAULT_OWNER_PLAN,
  onResult,
  onUndone,
  onDone,
  onCancel,
  stage: stageProp,
  defaultStage = "upload",
  onStageChange,
  className,
}: ImportContactsFlowProps) {
  const [own, setOwn] = useState<ImportContactsStage>(defaultStage);
  const stage = stageProp ?? own;
  const step = Math.max(0, STAGES.indexOf(stage));
  const go = (n: number) => {
    const next = STAGES[Math.min(Math.max(n, 0), STAGES.length - 1)];
    setOwn(next);
    onStageChange?.(next);
  };

  /* The backend's fields and team, unless the props say what and who. */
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
  const members = useMemo(() => membersProp ?? fromAdapter.members ?? [], [membersProp, fromAdapter.members]);
  const region = useMemo(() => ({ locale, country }), [locale, country]);
  // Read when a file arrives. A layout effect, so they are current before the upload's own effects start a read.
  const fieldsRef = useRef(baseFields);
  const regionRef = useRef(region);
  useLayoutEffect(() => {
    fieldsRef.current = baseFields;
    regionRef.current = region;
  });
  const startRef = useRef({ policy: defaultPolicy, ownerPlan: defaultOwnerPlan });

  /* The file and the choices made about it. */
  const [fileName, setFileName] = useState(source?.name ?? "");
  const [session, setSession] = useState<Session | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const patch = useCallback((p: Partial<Session>) => setSession((s) => (s ? { ...s, ...p } : s)), []);

  const read = useCallback(
    (result: ReadResult, file: File, opts: ReadOptions) => {
      setFileName(file.name);
      onRead?.(result, file, opts);
      if (result.status !== "ok") {
        setSession(null);
        setUnreadable(true);
        return;
      }
      setUnreadable(false);
      const mapping = suggestMapping(columnsOf(result.table), fieldsRef.current, regionRef.current);
      setSession({ table: result.table, mapping, created: [], fixes: {}, decisions: {}, policy: startRef.current.policy, picks: {}, overrides: {}, ownerPlan: startRef.current.ownerPlan });
    },
    [onRead],
  );

  const table = session?.table;
  const allFields = useMemo(() => [...baseFields, ...(session?.created ?? []).filter((c) => !baseFields.some((f) => f.key === c.key))], [baseFields, session?.created]);
  const columns = useMemo<SourceColumn[]>(() => (table ? columnsOf(table) : []), [table]);

  /* The pipeline, one derived value per step. Nothing is computed before the stage that needs it. */
  const validated = useMemo(() => (session && step >= 1 ? validateRows(session.table, session.mapping, allFields, { ...region, fixes: session.fixes }) : null), [session, step, allFields, region]);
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
  const retry = () => {
    setLookupError(undefined);
    setAttempt((n) => n + 1);
  };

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
  // The footer's numbers on Review: the same plan, before owners.
  const reviewPlan = useMemo(() => (planInput && step === 2 ? buildPlan(planInput) : null), [planInput, step]);

  /* The job: once it runs nothing goes back. */
  const [jobState, setJobState] = useState<JobState>("confirm");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [undone, setUndone] = useState(false);
  const job = step === 4 ? jobState : "confirm";
  const locked = step === 4 && job !== "confirm";

  /* The header and the live region follow the stage; focus lands on the heading when it changes. */
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    heading.current?.focus();
    setAnnounce(`Step ${step + 1} of ${STEPS.length}: ${STEP_COPY[step].title}`);
  }, [step]);
  const copy = STEP_COPY[step];
  const title = step === 4 ? JOB_TITLE[job] : copy.title;
  const hint = step === 0 ? copy.hint : job === "confirm" ? `${fileName} · ${copy.hint}` : fileName;

  /* The footer: a summary on the left, the way on and the way back on the right. */
  let note: ReactNode = null;
  let hintLine: ReactNode = null;
  let next: { label: string; disabled: boolean } | null = null;
  if (step === 0) {
    note = table ? `${rowsWord(table.rows.length)} · ${table.columns.length} ${table.columns.length === 1 ? "column" : "columns"}` : null;
    hintLine = table ? null : <span className={footerHint}>{unreadable ? "Choose another file" : "Drop a file first"}</span>;
    next = { label: "Map columns", disabled: !table };
  } else if (step === 1 && session && table) {
    const blocker = mappingBlocker(session.mapping, allFields);
    note = importedLine(session.mapping);
    hintLine = blocker ? <span className={footerHint}>{blocker}</span> : null;
    next = { label: `Review ${rowsWord(table.rows.length)}`, disabled: !!blocker };
  } else if (step === 2 || step === 3) {
    const shown = step === 2 ? reviewPlan : plan;
    note = !table ? null : !ready ? (lookupError ? "The lookup of your contacts failed." : "Looking for contacts that are already there…") : shown ? confirmSummary(shown) : null;
    next = { label: step === 2 ? "Owners" : "Confirm", disabled: !ready || !shown };
  } else if (step === 1) {
    next = { label: "Review", disabled: true };
  }

  const waiting = step >= 1 && !table;
  const steps = useMemo(() => STEPS.map((s) => ({ id: s, title: s })), []);

  return (
    <div className={cn("@container flex w-full min-w-0 flex-col gap-6", className)}>
      <header className="mb-[7px] flex flex-col gap-0.5">
        <h2 ref={heading} tabIndex={-1} className="text-[18.5px] leading-8 font-semibold tracking-[-0.01em] outline-none">
          {title}
        </h2>
        <p className="max-w-xl text-[13.5px] leading-6 text-muted-foreground [overflow-wrap:anywhere]">{hint}</p>
      </header>
      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>

      <Stepper size="sm" steps={steps} current={locked ? STEPS.length : step} onStepClick={locked ? undefined : go} aria-label="Import steps" />

      {setupError && (
        <p role="alert" className="text-[13px] text-red-700 dark:text-red-300">
          {setupError}
        </p>
      )}

      {/* The upload stays mounted, so Back finds the file, its encoding and its menus as they were. It is tuned to sit on
          the page: a calmer drop zone, a wider encoding menu, tighter preview rows. */}
      <div hidden={step !== 0} className="[&_[data-slot=head]]:pt-2 [&_[data-slot=opts]]:pt-3.5 [&_[data-slot=opts-row]]:gap-x-3.5 [&_[data-slot=opt]:first-child>span]:w-[240px] [&_tbody_td]:py-2 [&_[data-slot=opt]]:gap-3 [&>div]:text-[13px] [&>div>button[aria-describedby]]:gap-2.5 [&>div>button[aria-describedby]]:py-7 [&_.mt-3\.5]:mt-3 [&>div>button[aria-describedby]]:rounded-xl [&>div>button[aria-describedby]]:border-[color-mix(in_srgb,var(--foreground)_20%,transparent)] [&>div>button[aria-describedby]]:bg-[color-mix(in_srgb,var(--muted)_30%,var(--background))] [&>div>button[aria-describedby]>span:last-child]:text-[12px]">
        <ImportUpload
          source={source}
          locale={locale}
          limits={limits}
          onRead={read}
          onClear={() => {
            setSession(null);
            setUnreadable(false);
            setFileName("");
            onClear?.();
          }}
          sample={sample}
        />
      </div>

      {waiting && (
        <p role="status" className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
          {source && !unreadable ? (
            <>
              <Spinner className="size-4" label="" /> Reading {source.name}…
            </>
          ) : (
            "There is no file to work with yet: choose one on Upload."
          )}
        </p>
      )}

      {step === 1 && session && table && (
        <ColumnMapper
          columns={columns}
          fields={allFields}
          value={session.mapping}
          onChange={(mapping) => {
            patch({ mapping });
            onMappingChange?.(mapping);
          }}
          country={country}
          phoneFixes={validated?.phoneFixes}
          onCreateField={
            onCreateField &&
            ((column) => {
              const made = onCreateField(column);
              const taken = new Set(allFields.map((f) => f.key));
              let key = made.key;
              for (let i = 2; taken.has(key); i++) key = `${made.key}_${i}`;
              const field = { ...made, key, custom: true };
              patch({ created: [...session.created, field] });
              return field;
            })
          }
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
            onFix?.(key, value);
          }}
          clusters={grouped.clusters}
          possible={grouped.possible}
          decisions={session.decisions}
          onDecide={(id, d) => {
            patch({ decisions: { ...session.decisions, [id]: d } });
            onDecide?.(id, d);
          }}
          existing={lookup?.existing}
          records={lookup?.records}
          policy={session.policy}
          onPolicyChange={(policy) => {
            patch({ policy });
            onPolicyChange?.(policy);
          }}
          picks={session.picks}
          onPick={(line, id) => patch({ picks: { ...session.picks, [line]: id } })}
          overrides={session.overrides}
          onOverride={(line, field, side) => patch({ overrides: { ...session.overrides, [line]: { ...session.overrides[line], [field]: side } } })}
          checking={lookup === undefined && !lookupError}
          checkError={lookupError}
          onRetry={retry}
          country={country}
          fields={allFields}
        />
      )}

      {step === 3 && session && validated && planned && owners && (
        <OwnerRules
          members={members}
          plan={session.ownerPlan}
          onPlanChange={(ownerPlan) => {
            patch({ ownerPlan });
            onPlanChange?.(ownerPlan);
          }}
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
          onResult={(r) => {
            setResult(r);
            setUndone(false);
            onResult?.(r);
          }}
          onUndone={(report) => {
            setUndone(true);
            onUndone?.(report);
          }}
          onOpen={onDone ? () => onDone(undone ? null : result) : undefined}
        />
      )}
      {step >= 3 && table && !ready && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px]">
          {lookupError ? (
            <>
              <p role="alert" className="text-red-700 dark:text-red-300">
                {lookupError}
              </p>
              <Button variant="secondary" size="sm" onClick={retry}>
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
              <Button variant={next.disabled ? "secondary" : "primary"} disabled={next.disabled} onClick={() => go(step + 1)}>
                {next.label}
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

export default ImportContactsFlow;
