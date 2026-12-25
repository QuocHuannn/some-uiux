"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Combobox } from "@/components/ui/some-uiux/combobox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { PROBLEM_TEXT, decisionOf, differingFields, identityWords } from "../import-core";
import type { Cluster, Decision, ExistingMatch, ImportPolicy, PossibleGroup, ProblemGroup, Rec, Side, TargetField, Validated, ValueFixes } from "../import-core";
import { POLICY_OPTIONS, POLICY_TEXT, applyLabel, clusterColumns, defaultSide, matchDetail, needPick, openBlocking, problemConsequence, recordLabel, resolvedRecord, rowsLabel, skipLabel, unitLine, valuesOfLine } from "./import-review-utils";

export * from "./import-review-utils";

/**
 * Import Review: what will happen to every row before anything is written. Problems fixed once per value, the same
 * person combined inside the file, possible duplicates listed but never merged, and one policy for contacts that are
 * already there, with a compare sheet per contact.
 */
export interface ImportReviewProps {
  /** From validateRows(table, mapping, fields, { country, fixes }). */
  validated: Validated;
  /** A value for every row with that field and value; null skips those rows; undefined clears the fix. */
  fixes?: ValueFixes;
  onFix?: (key: string, value: string | null | undefined) => void;
  /** From clusterRows(rows, [...DEFAULT_MATCH_RULES, ...POSSIBLE_RULES]). */
  clusters?: Cluster[];
  possible?: PossibleGroup[];
  /** Per group id. Default: combine clusters, keep possible duplicates apart. */
  decisions?: Record<string, Decision>;
  onDecide?: (id: string, decision: Decision) => void;
  /** From your adapter's findMatches and records. */
  existing?: ExistingMatch[];
  records?: Record<string, Rec>;
  /** What happens to contacts already there. Default "fill-empty". */
  policy?: ImportPolicy;
  onPolicyChange?: (policy: ImportPolicy) => void;
  /** The contact a row updates when several match: line -> record id. */
  picks?: Record<number, string>;
  onPick?: (line: number, recordId: string) => void;
  /** Sides picked in the compare sheet: line -> field -> file | existing. */
  overrides?: Record<number, Record<string, Side>>;
  onOverride?: (line: number, field: string, side: Side) => void;
  /** The match lookup's state. */
  checking?: boolean;
  checkError?: string;
  onRetry?: () => void;
  /** "VN" shows phones as 0xx (the values are already shown as validateRows saved them). */
  country?: string;
  /** The fields of your CRM, for the labels of the compare sheet. Default: the mapped ones. */
  fields?: TargetField[];
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Controlled when the prop is given, else its own state. */
function useChoice<T>(value: T | undefined, initial: T): [T, (next: T) => void] {
  const [own, setOwn] = useState(initial);
  return [value ?? own, setOwn];
}

export function ImportReview({
  validated,
  fixes,
  onFix,
  clusters = [],
  possible = [],
  decisions,
  onDecide,
  existing,
  records = {},
  policy: policyProp,
  onPolicyChange,
  picks: picksProp,
  onPick,
  overrides: overridesProp,
  onOverride,
  checking,
  checkError,
  onRetry,
  fields: allFields,
  className,
}: ImportReviewProps) {
  const [policy, setPolicy] = useChoice(policyProp, "fill-empty" as ImportPolicy);
  const [picks, setPicks] = useChoice(picksProp, {} as Record<number, string>);
  const [overrides, setOverrides] = useChoice(overridesProp, {} as Record<number, Record<string, Side>>);
  const [own, setOwn] = useState<Record<string, Decision>>({});
  const [compare, setCompare] = useState<number | null>(null);
  // The row the sheet shows, kept while the sheet closes.
  const [lastCompare, setLastCompare] = useState(0);
  if (compare !== null && compare !== lastCompare) setLastCompare(compare);
  const decide = { ...own, ...decisions };
  const fields = allFields ?? validated.fields;

  const decideGroup = (id: string, d: Decision) => {
    setOwn((o) => ({ ...o, [id]: d }));
    onDecide?.(id, d);
  };
  const pick = (line: number, id: string) => {
    setPicks({ ...picks, [line]: id });
    onPick?.(line, id);
  };
  const override = (line: number, field: string, side: Side) => {
    setOverrides({ ...overrides, [line]: { ...overrides[line], [field]: side } });
    onOverride?.(line, field, side);
  };

  const matches = existing ?? [];
  const showExisting = checking || !!checkError || matches.length > 0;
  const waiting = needPick(matches, picks, policy);
  const blocking = openBlocking(validated.groups);

  return (
    <div className={cn("flex w-full flex-col gap-4 text-[13.5px] text-foreground", className)}>
      {validated.groups.length > 0 && (
        <Section
          title="Rows with problems"
          count={validated.problemRows}
          badge={blocking ? <Badge tone="danger" size="md">Fix or skip</Badge> : <Badge tone="success">All handled</Badge>}
          description="Grouped by value: one fix covers every row with that value."
        >
          <ul>
            {validated.groups.map((g) => (
              <ProblemItem key={g.key} group={g} fields={fields} fix={fixes?.[g.key] ?? g.fix} onFix={onFix} />
            ))}
          </ul>
        </Section>
      )}

      {clusters.length > 0 && (
        <Section
          title="Duplicates inside the file"
          count={clusters.length}
          badge={<Badge tone="neutral">{clusters.every((c) => decisionOf(c.id, decide, "combine") === "combine") ? "Combine" : clusters.every((c) => decisionOf(c.id, decide, "combine") === "apart") ? "Kept apart" : "Mixed"}</Badge>}
          description="Same email, phone or code after cleaning. Combined into one contact; the accented spelling wins."
        >
          <ul>
            {clusters.map((c) => (
              <ClusterItem key={c.id} cluster={c} validated={validated} fields={fields} decision={decisionOf(c.id, decide, "combine")} onDecide={(d) => decideGroup(c.id, d)} />
            ))}
          </ul>
        </Section>
      )}

      {possible.length > 0 && (
        <Section
          title="Possible duplicates"
          count={possible.length}
          badge={<Badge tone="warning">Your call</Badge>}
          description="Same name once accents are set aside, nothing else in common. Kept apart unless you say they are one person."
        >
          <ul>
            {possible.map((g) => (
              <PossibleItem key={g.id} group={g} decision={decisionOf(g.id, decide, "apart")} onDecide={(d) => decideGroup(g.id, d)} />
            ))}
          </ul>
          <p className="border-t bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] px-5 py-2.5 text-[12.5px] leading-[18px] text-muted-foreground">Many people share a name. A matching phone, email or customer code makes it a duplicate; a name alone does not.</p>
        </Section>
      )}

      {showExisting && (
        <Section
          title="Already in your contacts"
          count={checking || checkError ? undefined : matches.length}
          badge={waiting ? <Badge tone="warning">{waiting} need a pick</Badge> : undefined}
          description={POLICY_TEXT[policy]}
        >
          {checking ? (
            <p role="status" className="flex items-center gap-2 px-5 py-4 text-muted-foreground">
              <Spinner label="" className="size-3.5" />
              Checking your contacts…
            </p>
          ) : checkError ? (
            <div role="alert" className="flex items-center justify-between gap-3 px-5 py-4">
              <p className="text-red-700 dark:text-red-300">{checkError}</p>
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Try again
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="px-5 py-3">
                <Segments label="What happens to contacts already there" options={POLICY_OPTIONS} value={policy} onChange={(v) => (setPolicy(v), onPolicyChange?.(v))} />
              </div>
              <ul>
                {matches.map((m) => {
                  const unit = valuesOfLine(m.line, validated, clusters, decide);
                  const recordId = resolvedRecord(m, picks);
                  const record = recordId ? records[recordId] : undefined;
                  const choosing = m.recordIds.length > 1 && (policy === "fill-empty" || policy === "overwrite");
                  return (
                    <li key={m.line} className="flex items-center justify-between gap-3 border-t px-5 py-3">
                      <div className="min-w-0">
                        <div className="truncate">
                          <span className="font-medium">{unit.name || unit.email || `Row ${m.line}`}</span>
                          <span className="text-muted-foreground"> · row {m.line}</span>
                        </div>
                        <div className="text-[12.5px] text-muted-foreground">{matchDetail(m, unit, record, picks)}</div>
                      </div>
                      {!m.restricted && (policy === "fill-empty" || policy === "overwrite") && (
                        <div className="flex flex-none items-center gap-2">
                          {choosing && (
                            <Combobox
                              size="sm"
                              className="w-[226px]"
                              aria-label={`Contact for row ${m.line}`}
                              placeholder="Pick a contact"
                              value={picks[m.line] ?? null}
                              onValueChange={(id) => pick(m.line, id)}
                              options={m.recordIds.map((id) => ({ value: id, label: records[id] ? recordLabel(records[id]) : id }))}
                            />
                          )}
                          <Button variant="secondary" size="sm" onClick={() => setCompare(m.line)} aria-label={`Compare row ${m.line}`}>
                            Compare
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Section>
      )}

      <CompareSheet
        line={compare}
        shownLine={lastCompare}
        match={matches.find((m) => m.line === lastCompare)}
        unit={valuesOfLine(lastCompare, validated, clusters, decide)}
        records={records}
        fields={fields}
        picks={picks}
        policy={policy}
        overrides={overrides[lastCompare] ?? {}}
        onPick={(id) => pick(lastCompare, id)}
        onOverride={(field, side) => override(lastCompare, field, side)}
        onClose={() => setCompare(null)}
      />
    </div>
  );
}

/* ── A section with a disclosure ── */

function Section({ title, count, badge, description, children }: { title: string; count?: number; badge?: ReactNode; description: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <header className="relative px-5 py-3.5">
        <div className="flex items-start gap-3">
          <h3 className="min-w-0 flex-1 text-[14px] leading-5 font-semibold">
            <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex cursor-pointer items-center gap-3 text-left outline-none after:absolute after:inset-0 focus-visible:after:rounded-2xl focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring">
              <svg {...svg} strokeWidth="1.6" className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", !open && "-rotate-90")}>
                <path d="m4 6 4 4 4-4" />
              </svg>
              <span>
                {title}
                {count !== undefined && ` · ${count}`}
              </span>
            </button>
          </h3>
          {badge && <div className="relative z-10 flex-none">{badge}</div>}
        </div>
        <p className="max-w-[566px] pl-[26px] text-[12.5px] leading-[18px] text-muted-foreground">{description}</p>
      </header>
      <div id={id} hidden={!open} className="border-t">
        {children}
      </div>
    </section>
  );
}

/** The policy control: options at their natural width, the chosen one lifted. Arrow keys move and choose. */
function Segments<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = options.findIndex((o) => o.value === value);
    const next = options[(at + step + options.length) % options.length];
    onChange(next.value);
    ref.current?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="inline-flex rounded-[10px] bg-muted p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-value={o.value}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-6 cursor-pointer rounded-[8px] px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
              on ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_3px_rgb(0_0_0/0.08)] dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))]" : "text-muted-foreground hover:text-foreground",
              focusRing,
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Problems ── */

function ProblemItem({ group, fields, fix, onFix }: { group: ProblemGroup; fields: TargetField[]; fix: string | null | undefined; onFix?: (key: string, value: string | null | undefined) => void }) {
  const [draft, setDraft] = useState("");
  const label = fields.find((f) => f.key === group.field)?.label ?? group.field;
  const n = group.lines.length;
  const text = group.kind === "no-identity" ? `No ${identityWords(fields)}` : PROBLEM_TEXT[group.kind];
  const choices = group.options;
  const names = `${label} ${text}`;
  return (
    <li className="border-t px-5 pt-3 pb-4 first:border-t-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px]">
        <span className="font-medium leading-[19px]">{label}</span>
        <span className="leading-[19px] text-muted-foreground">{text}</span>
        {group.value && <code className="-my-px rounded-md bg-muted px-[5px] py-[3px] font-mono text-[13px] leading-[16px]">{group.value}</code>}
      </div>
      <p className="mt-[3px] text-[12.5px] text-muted-foreground">
        {rowsLabel(group.lines)} · {problemConsequence(group)}
      </p>
      {group.status === "fixed" && typeof fix === "string" ? (
        <FixedLine>
          Fixed to <span className="font-medium text-foreground">{fix}</span> for {n === 1 ? "1 row" : `${n} rows`}
          <Button variant="quiet" size="sm" className="ml-2" onClick={() => onFix?.(group.key, undefined)}>
            Undo
          </Button>
        </FixedLine>
      ) : group.status === "skipped" ? (
        <FixedLine>
          {n === 1 ? "This row is skipped" : `These ${n} rows are skipped`}
          <Button variant="quiet" size="sm" className="ml-2" onClick={() => onFix?.(group.key, undefined)}>
            Undo
          </Button>
        </FixedLine>
      ) : (
        <>
          {typeof fix === "string" && <p className="mt-1 text-[12.5px] text-red-700 dark:text-red-300">{fix} is still not valid.</p>}
          {group.kind !== "no-identity" && (
            <div className="mt-[11px] flex items-center gap-2">
              {choices ? (
                <Select size="sm" className="w-[162px]" aria-label={`Value for ${names}`} placeholder="Pick a value" options={choices} value={draft} onChange={(e) => setDraft(e.target.value)} />
              ) : (
                <Input size="sm" className="w-[162px]" aria-label={`Correct value for ${names}`} placeholder="Correct value" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && draft.trim() && onFix?.(group.key, draft.trim())} />
              )}
              <Button variant="secondary" size="sm" disabled={!draft.trim()} onClick={() => onFix?.(group.key, draft.trim())}>
                {applyLabel(n)}
              </Button>
            </div>
          )}
          <div className="mt-[13px] text-center">
            <Button variant="quiet" size="sm" onClick={() => onFix?.(group.key, null)}>
              {skipLabel(n)}
            </Button>
          </div>
        </>
      )}
    </li>
  );
}

function FixedLine({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[12.5px] text-muted-foreground">{children}</p>;
}

/* ── Duplicates inside the file ── */

function ClusterItem({ cluster, validated, fields, decision, onDecide }: { cluster: Cluster; validated: Validated; fields: TargetField[]; decision: Decision; onDecide: (d: Decision) => void }) {
  const rows = cluster.lines.map((l) => validated.rows.find((r) => r.line === l)!).filter(Boolean);
  const columns = clusterColumns(rows.map((r) => r.values), fields);
  return (
    <li className="border-t px-5 pt-3.5 pb-3 first:border-t-0">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <span className="font-medium">
          {cluster.lines.length} rows, {cluster.reason}
        </span>
        <SegmentedControl
          size="sm"
          aria-label={`Rows ${cluster.lines.join(", ")}`}
          options={[
            { value: "combine", label: "Combine" },
            { value: "apart", label: "Keep apart" },
          ]}
          value={decision}
          onValueChange={(v) => onDecide(v as Decision)}
        />
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-max border-collapse text-left text-[12.5px]">
          <caption className="sr-only">Rows {cluster.lines.join(", ")} and the contact they become</caption>
          <thead>
            <tr className="bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))] text-muted-foreground">
              <th scope="col" className="w-[56px] px-3 py-1.5 font-normal">Row</th>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-3 py-1.5 font-normal">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.line} className="border-t">
                <td className="px-3 py-1.5 text-muted-foreground tabular-nums">{r.line}</td>
                {columns.map((c) => (
                  <Cell key={c.key} value={r.values[c.key]} />
                ))}
              </tr>
            ))}
            {decision === "combine" && (
              <tr className="border-t bg-emerald-500/[0.08]">
                <td className="px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-400">Kept</td>
                {columns.map((c) => (
                  <Cell key={c.key} value={cluster.merged[c.key]} />
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </li>
  );
}

function Cell({ value }: { value: string | undefined }) {
  return <td className={cn("px-3 py-1.5 whitespace-nowrap", !value && "text-muted-foreground")}>{value || "empty"}</td>;
}

/* ── Possible duplicates ── */

function PossibleItem({ group, decision, onDecide }: { group: PossibleGroup; decision: Decision; onDecide: (d: Decision) => void }) {
  return (
    <li className="border-t px-5 py-3.5 pb-[15px] first:border-t-0">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {group.units.map((u) => (
          <li key={u.line} className="min-w-0 rounded-xl border bg-card px-3 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
            <div className="truncate text-[13.5px] leading-[18px] font-medium">{u.values.name}</div>
            <div className="truncate text-[12.5px] leading-[18px] text-muted-foreground">{unitLine(u)}</div>
          </li>
        ))}
      </ul>
      <RadioGroup
        size="sm"
        className="mt-3.5"
        aria-label={`${group.units[0]?.values.name ?? "These rows"}: ${group.units.length} possible duplicates`}
        value={decision === "combine" ? "combine" : "apart"}
        onValueChange={(v) => onDecide(v as Decision)}
        options={[
          { value: "apart", label: "Keep both" },
          { value: "combine", label: "Same person" },
        ]}
      />
    </li>
  );
}

/* ── The compare sheet ── */

function CompareSheet({
  line,
  shownLine,
  match,
  unit,
  records,
  fields,
  picks,
  policy,
  overrides,
  onPick,
  onOverride,
  onClose,
}: {
  line: number | null;
  shownLine: number;
  match: ExistingMatch | undefined;
  unit: Record<string, string>;
  records: Record<string, Rec>;
  fields: TargetField[];
  picks: Record<number, string>;
  policy: ImportPolicy;
  overrides: Record<string, Side>;
  onPick: (id: string) => void;
  onOverride: (field: string, side: Side) => void;
  onClose: () => void;
}) {
  const recordId = match ? resolvedRecord(match, picks) : undefined;
  const record = recordId ? records[recordId] : undefined;
  const label = (key: string) => fields.find((f) => f.key === key)?.label ?? key;
  const shown = (k: string) => fields.some((f) => f.key === k && f.type !== "owner");
  const differ = record ? differingFields(unit, record.values).filter(shown) : [];
  const filled = record ? Object.keys(unit).filter((k) => unit[k] && !record.values[k] && shown(k)) : [];
  const name = unit.name || unit.email || `Row ${shownLine}`;
  return (
    <Dialog
      open={line !== null}
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={`Compare ${name}`}
      description={`Row ${shownLine} of the file and the contact it matches. Pick the value each field keeps.`}
      footer={<Button onClick={onClose}>Done</Button>}
    >
      {match && match.recordIds.length > 1 && (
        <div className="mb-3">
          <Combobox
            size="sm"
            aria-label="Contact to compare with"
            placeholder="Pick a contact"
            value={picks[shownLine] ?? null}
            onValueChange={onPick}
            options={match.recordIds.map((id) => ({ value: id, label: records[id] ? recordLabel(records[id]) : id }))}
          />
        </div>
      )}
      {!record ? (
        <p className="py-2 text-muted-foreground">Pick a contact to compare with.</p>
      ) : (
        <div className="flex flex-col gap-4 pb-2">
          {differ.length === 0 && <p className="text-muted-foreground">Nothing differs: both have the same value wherever both have one.</p>}
          {differ.map((key) => (
            <RadioGroup
              key={key}
              legend={label(key)}
              size="sm"
              value={overrides[key] ?? defaultSide(policy)}
              onValueChange={(v) => onOverride(key, v as Side)}
              options={[
                { value: "file", label: <span>From the file: <span className="font-medium">{unit[key]}</span></span> },
                { value: "existing", label: <span>Already there: <span className="font-medium">{record.values[key]}</span></span> },
              ]}
            />
          ))}
          {filled.length > 0 && (
            <div>
              <div className="text-[12.5px] font-medium">Added from the file</div>
              <ul className="mt-1 text-[12.5px] text-muted-foreground">
                {filled.map((k) => (
                  <li key={k}>
                    {label(k)}: {unit[k]}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
