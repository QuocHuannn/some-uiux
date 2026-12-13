"use client";
/** @registry name="eval-suite" type="ui" title="Eval Suite" description="Eval cases for an agent or a prompt, run against several models or prompt versions: pass rate and how it moved, a case by target grid, regressions marked, and the detail behind every failure." */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { BotGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import {
  ASSERTION_LABEL,
  STATUS_LABEL,
  cellSentence,
  formatDelta,
  formatLatency,
  formatRate,
  formatScore,
  indexResults,
  isBad,
  isDone,
  isRegressed,
  keyOf,
  passRate,
  wordDiff,
  type EvalCase,
  type EvalFilter,
  type EvalResult,
  type EvalStatus,
  type EvalSuiteProps,
  type EvalTarget,
} from "./eval-utils";

export { keyOf, passRate, isRegressed, wordDiff } from "./eval-utils";
export type { EvalAssertion, EvalCase, EvalFilter, EvalResult, EvalStatus, EvalSuiteProps, EvalTarget } from "./eval-utils";

const CSS = `
@keyframes su-eval-sweep { from { background-position: 160% 0; } to { background-position: -60% 0; } }
.su-eval-running { background-image: linear-gradient(100deg, transparent 20%, color-mix(in srgb, var(--color-sky-500) 22%, transparent) 50%, transparent 80%); background-size: 60% 100%; background-repeat: no-repeat; animation: su-eval-sweep 1.4s linear infinite; }
@media (prefers-reduced-motion: reduce) { .su-eval-running { animation: none; background-image: none; } }
`;

/* ── Icons ── */

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Check = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Cross = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);
const Wave = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M2 9c1.5-3 3-3 4.5 0S9.5 12 11 9s2-2 3-1" />
  </svg>
);
const Alert = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M8 2.5l6 10.5H2z" />
    <path d="M8 6.5v3M8 11.2v.1" />
  </svg>
);
const Dash = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M5 8h6" />
  </svg>
);

const TONE: Record<EvalStatus, string> = {
  queued: "text-muted-foreground",
  running: "text-sky-600 dark:text-sky-400",
  pass: "text-emerald-600 dark:text-emerald-400",
  fail: "text-red-600 dark:text-red-400",
  flaky: "text-amber-600 dark:text-amber-400",
  error: "text-red-600 dark:text-red-400",
};

function StatusIcon({ status, className }: { status: EvalStatus; className?: string }) {
  const cls = cn(TONE[status], className);
  if (status === "pass") return <Check className={cls} />;
  if (status === "fail") return <Cross className={cls} />;
  if (status === "flaky") return <Wave className={cls} />;
  if (status === "error") return <Alert className={cls} />;
  if (status === "running") return <Spinner label="" className={cn("size-3.5", cls)} />;
  return <Dash className={cls} />;
}

function ModelMark({ target, size = 14 }: { target: EvalTarget; size?: number }) {
  const icon = modelIcon(target.model ?? target.label);
  return (
    <span className="grid shrink-0 place-items-center text-foreground" style={{ width: size, height: size }}>
      {icon ?? <span className="grid size-full place-items-center [&>svg]:size-full"><BotGlyph /></span>}
    </span>
  );
}

/* ── Grid cell ── */

const CELL_BG: Record<EvalStatus, string> = {
  queued: "bg-muted/60 hover:bg-muted",
  running: "su-eval-running bg-sky-500/[0.07]",
  pass: "bg-emerald-500/[0.06] hover:bg-emerald-500/[0.11]",
  fail: "bg-red-500/[0.08] hover:bg-red-500/[0.13]",
  flaky: "bg-amber-500/[0.08] hover:bg-amber-500/[0.13]",
  error: "bg-red-500/[0.08] hover:bg-red-500/[0.13]",
};

function Cell({
  result,
  regressed,
  selected,
  label,
  row,
  col,
  onOpen,
  onKeyDown,
}: {
  result: EvalResult | undefined;
  regressed: boolean;
  selected: boolean;
  label: string;
  row: number;
  col: number;
  onOpen: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const status = result?.status ?? "queued";
  const done = isDone(status);
  const history = result?.history;
  // The stronger red of a regressed cell takes muted text under 4.5:1, so its secondary text steps up to the foreground.
  const sub = regressed ? "text-foreground/80" : "text-muted-foreground";
  return (
    <button
      type="button"
      data-su-cell={result ? keyOf(result.caseId, result.targetId) : undefined}
      data-su-row={row}
      data-su-col={col}
      aria-label={label}
      aria-expanded={selected}
      disabled={!done}
      onClick={onOpen}
      onKeyDown={onKeyDown}
      className={cn(
        "relative flex h-11 w-full min-w-[124px] cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left transition-[background-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        CELL_BG[status],
        regressed && "bg-red-500/[0.16] hover:bg-red-500/[0.2]",
        selected && "outline-2 outline-foreground outline-solid",
      )}
    >
      <StatusIcon status={status} />
      {done ? (
        <span className="flex min-w-0 flex-col">
          <span className="flex items-baseline gap-1.5 text-[12.5px] leading-[1.25] font-medium text-foreground tabular-nums">
            {formatScore(result?.score)}
            {status === "flaky" && history && history.length > 0 && (
              <span className={cn("text-[11px] font-normal", sub)}>
                {history.filter(Boolean).length}/{history.length}
              </span>
            )}
          </span>
          <span className={cn("text-[11px] leading-[1.25] tabular-nums", sub)}>{formatLatency(result?.latencyMs)}</span>
        </span>
      ) : (
        <span className={cn("text-[12.5px]", sub)}>{STATUS_LABEL[status]}</span>
      )}
    </button>
  );
}

/* ── Detail ── */

function Field({ label, children, tone }: { label: string; children: ReactNode; tone?: "fail" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <div className={cn("rounded-lg border px-3.5 py-2.5 text-[13.5px] leading-[1.5] break-words whitespace-pre-wrap text-foreground", tone === "fail" ? "border-red-500/30 bg-card" : "border-border bg-card")}>{children}</div>
    </div>
  );
}

function Marked({ text, range }: { text: string; range?: [number, number] }) {
  if (!range) return <>{text}</>;
  const [a, b] = range;
  return (
    <>
      {text.slice(0, a)}
      <mark className="rounded-[3px] bg-red-500/15 px-px text-foreground underline decoration-red-500 decoration-wavy decoration-1 underline-offset-[3px]">{text.slice(a, b)}</mark>
      {text.slice(b)}
    </>
  );
}

function DiffLine({ sign, parts }: { sign: "−" | "+"; parts: { text: string; changed: boolean }[] }) {
  const del = sign === "−";
  return (
    <div className={cn("flex gap-3 px-3 py-1 font-mono text-[12.5px] leading-[1.6]", del ? "bg-red-500/8" : "bg-emerald-500/8")}>
      <span aria-hidden="true" className="w-4 shrink-0 text-right text-muted-foreground">1</span>
      <span aria-hidden="true" className={cn("w-3 shrink-0", del ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400")}>{sign}</span>
      <span className="sr-only">{del ? "Removed:" : "Added:"}</span>
      <span className="min-w-0 break-words whitespace-pre-wrap">
        {parts.map((p, i) => (
          <span key={i} className={cn(p.changed && p.text.trim() && (del ? "rounded-[3px] bg-red-500/18" : "rounded-[3px] bg-emerald-500/18"))}>
            {p.text}
          </span>
        ))}
      </span>
    </div>
  );
}

function Detail({ c, t, r, regressed, onClose }: { c: EvalCase; t: EvalTarget; r: EvalResult; regressed: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const bad = r.status !== "pass";
  const diff = r.status !== "pass" && r.output != null && (c.assertion === "exact" || c.assertion === "json-schema") ? wordDiff(c.expected, r.output) : null;
  const reason = r.reason ?? (r.status === "pass" ? (c.assertion === "judge" ? "Meets the rubric." : "Meets the assertion.") : undefined);
  const stats: [string, ReactNode][] = [
    ["Score", formatScore(r.score)],
    ["Latency", formatLatency(r.latencyMs)],
  ];
  if (r.tokens) stats.push(["Tokens", `${r.tokens.in} in · ${r.tokens.out} out`]);
  if (r.costUsd != null) stats.push(["Cost", `$${r.costUsd.toFixed(4)}`]);
  if (r.history?.length) stats.push(["Last runs", `${r.history.filter(Boolean).length} of ${r.history.length} passed`]);
  return (
    <section aria-label={`${c.title} on ${t.label}`} className="border-t border-border px-4 pt-4 pb-5">
      <div className="flex items-start gap-2.5">
        <StatusIcon status={r.status} className="mt-[5px]" />
        <div className="min-w-0 flex-1">
          <h4 className="text-[14px] leading-[22px] font-semibold text-foreground">{c.title}</h4>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-muted-foreground">
            <ModelMark target={t} />
            <span>
              {t.label} · {STATUS_LABEL[r.status]} · {ASSERTION_LABEL[c.assertion]}
            </span>
            {regressed && <span className="text-red-700 dark:text-red-400">· Regressed</span>}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close detail"
          onClick={onClose}
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          <Cross className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-3.5">
        {reason && (
          <p className={cn("rounded-lg px-4 py-2.5 text-[13.5px]", bad ? "bg-red-500/8 text-red-700 dark:bg-red-500/12 dark:text-red-300" : "bg-emerald-500/8 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300")}>{reason}</p>
        )}
        <Field label="Input">{c.input}</Field>
        {r.output != null && (
          <Field label="Output" tone={r.failedRange ? "fail" : undefined}>
            {r.failedRange && <span className="sr-only">Failed here: </span>}
            <Marked text={r.output} range={r.failedRange} />
          </Field>
        )}
        <Field label={c.assertion === "judge" ? "Rubric" : "Expected"}>
          <span className={cn(c.assertion === "regex" && "font-mono text-[12.5px]")}>{c.expected}</span>
        </Field>
        {diff && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-muted-foreground">Expected vs output</span>
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="border-b border-border bg-muted/50 px-3 py-1.5 font-mono text-[12.5px] text-muted-foreground">@@ −1,1 +1,1 @@</div>
              <DiffLine sign="−" parts={diff.removed} />
              <DiffLine sign="+" parts={diff.added} />
            </div>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1 text-[13.5px]">
          {stats.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="text-[12.5px] text-muted-foreground">{k}</dt>
              <dd className="text-foreground tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ── Suite ── */

function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [own, setOwn] = useState(initial);
  const current = value ?? own;
  return [
    current,
    (v: T) => {
      if (value === undefined) setOwn(v);
      onChange?.(v);
    },
  ];
}

/** Eval cases by targets: pass rate and delta, a grid of cells, regressions, filters, a model selector, a run with progress and the detail of one cell. */
export function EvalSuite({
  name,
  cases,
  targets,
  results,
  previous,
  lastRun,
  running = false,
  onRun,
  shown: shownProp,
  defaultShown,
  onShownChange,
  filter: filterProp,
  defaultFilter = "all",
  onFilterChange,
  selected: selectedProp,
  onSelectedChange,
  className,
}: EvalSuiteProps) {
  const [shownIds, setShown] = useControlled(shownProp, defaultShown ?? targets.map((t) => t.id), onShownChange);
  const [filter, setFilter] = useControlled<EvalFilter>(filterProp, defaultFilter, onFilterChange);
  const [selected, setSelected] = useControlled<string | null>(selectedProp, null, onSelectedChange);
  const gridRef = useRef<HTMLDivElement>(null);

  const now = useMemo(() => indexResults(results), [results]);
  const before = useMemo(() => indexResults(previous), [previous]);
  const cols = targets.filter((t) => shownIds.includes(t.id));
  const colIds = cols.map((t) => t.id);
  const caseIds = cases.map((c) => c.id);
  const colKey = colIds.join("|");
  const caseKey = caseIds.join("|");

  const rate = passRate(now, caseIds, colIds);
  // The delta compares the same finished cells in the last run.
  const delta = useMemo(() => {
    if (!previous || rate == null) return null;
    const same = passRate(new Map([...before].filter(([k]) => isDone(now.get(k)?.status))), caseIds, colIds);
    return same == null ? null : rate - same;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, before, previous, rate, colKey, caseKey]);

  const statusOf = (c: EvalCase, t: EvalTarget): EvalResult | undefined => now.get(keyOf(c.id, t.id)) ?? (running ? { caseId: c.id, targetId: t.id, status: "queued" } : undefined);
  const regressedAt = (c: EvalCase, t: EvalTarget) => isRegressed(now.get(keyOf(c.id, t.id)), before.get(keyOf(c.id, t.id)));

  const failing = cases.filter((c) => cols.some((t) => {
    const s = now.get(keyOf(c.id, t.id))?.status;
    return isBad(s) || s === "flaky";
  }));
  const regressions = cases.filter((c) => cols.some((t) => regressedAt(c, t)));
  const rows = filter === "failing" ? failing : filter === "regressions" ? regressions : cases;

  const total = cases.length * cols.length;
  const finished = cols.reduce((n, t) => n + cases.filter((c) => isDone(now.get(keyOf(c.id, t.id))?.status)).length, 0);
  const regressionCells = cases.reduce((n, c) => n + cols.filter((t) => regressedAt(c, t)).length, 0);

  // Keep the open cell while it exists; a filter or a column change that hides it closes the panel.
  const openCase = selected ? cases.find((c) => selected.startsWith(`${c.id}::`)) : undefined;
  const openTarget = selected && openCase ? targets.find((t) => keyOf(openCase.id, t.id) === selected) : undefined;
  const openResult = selected ? now.get(selected) : undefined;
  const visible = !!openCase && !!openTarget && !!openResult && rows.includes(openCase) && cols.includes(openTarget);

  useEffect(() => {
    if (selected && !visible) setSelected(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, selected]);

  const toggleTarget = (id: string) => {
    const on = shownIds.includes(id);
    if (on && shownIds.length === 1) return;
    setShown(targets.filter((t) => (t.id === id ? !on : shownIds.includes(t.id))).map((t) => t.id));
  };

  const move = (e: KeyboardEvent<HTMLButtonElement>, row: number, col: number) => {
    if (e.key === "Escape" && selected) {
      e.stopPropagation();
      setSelected(null);
      return;
    }
    const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const step = d[e.key];
    if (!step) return;
    e.preventDefault();
    const next = gridRef.current?.querySelector<HTMLButtonElement>(`[data-su-row="${row + step[0]}"][data-su-col="${col + step[1]}"]:not(:disabled)`);
    next?.focus();
  };

  const labelCount = (label: string, n: number) => (finished > 0 && n > 0 ? `${label} ${n}` : label);
  const announce = running ? `Running ${finished} of ${total}.` : rate == null ? "" : `Pass rate ${formatRate(rate)}.${regressionCells ? ` ${regressionCells} ${regressionCells === 1 ? "regression" : "regressions"}.` : ""}`;

  return (
    <section
      aria-label={typeof name === "string" ? name : "Eval suite"}
      className={cn("overflow-hidden rounded-[16px] border border-border bg-card", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selected) setSelected(null);
      }}
    >
      <style href="su-eval-suite" precedence="default">
        {CSS}
      </style>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-foreground">{name}</h3>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {cases.length} {cases.length === 1 ? "case" : "cases"} · {cols.length} {cols.length === 1 ? "target" : "targets"}
            {lastRun != null && <> · Last run {lastRun}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[26px] leading-[26px] font-semibold text-foreground tabular-nums">{formatRate(rate)}</span>
          <span className="text-[12px] text-muted-foreground">pass rate</span>
          {delta != null && (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums",
                Math.round(delta * 10) === 0 ? "bg-muted text-muted-foreground" : delta < 0 ? "bg-red-500/12 text-red-700 dark:bg-red-500/18 dark:text-red-300" : "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/18 dark:text-emerald-300",
              )}
            >
              {formatDelta(delta)}
            </span>
          )}
        </div>
        {(onRun || running) && (
          <Button size="sm" loading={running} onClick={onRun}>
            {running ? `Running ${finished}/${total}` : "Run suite"}
          </Button>
        )}
      </header>
      <div role={running ? "progressbar" : undefined} aria-label={running ? "Suite progress" : undefined} aria-valuemin={running ? 0 : undefined} aria-valuemax={running ? total : undefined} aria-valuenow={running ? finished : undefined} aria-hidden={running ? undefined : true} className="h-0.5">
        {running && <div className="h-full bg-sky-500 transition-[width] duration-(--su-dur-slow) ease-(--su-ease-out)" style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
        <div role="group" aria-label="Targets shown" className="flex flex-wrap items-center gap-1.5">
          {targets.map((t) => {
            const on = shownIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTarget(t.id)}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12px] transition-colors duration-(--su-dur-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:h-9",
                  on ? "bg-foreground/6 text-foreground dark:bg-foreground/10" : "text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground",
                )}
              >
                <ModelMark target={t} />
                {t.label}
              </button>
            );
          })}
        </div>
        <SegmentedControl
          aria-label="Filter cases"
          size="sm"
          className="ml-auto"
          value={filter}
          onValueChange={(v) => setFilter(v as EvalFilter)}
          options={[
            { value: "all", label: "All" },
            { value: "failing", label: labelCount("Failing", failing.length) },
            { value: "regressions", label: labelCount("Regressions", regressions.length) },
          ]}
        />
      </div>
      <div ref={gridRef} className="overflow-x-auto">
        <table className="w-full min-w-max border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-[267px] min-w-[267px] max-w-[267px] border-b border-border bg-card px-4 py-2 text-[12px] font-medium text-muted-foreground">
                Case
              </th>
              {cols.map((t) => {
                const tr = passRate(now, caseIds, [t.id]);
                return (
                  <th key={t.id} scope="col" className="min-w-[136px] border-b border-border p-2 align-top font-normal">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-foreground">
                      <ModelMark target={t} size={16} />
                      {t.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground tabular-nums">
                      {t.note ? `${t.note} · ` : ""}
                      {formatRate(tr)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={cols.length + 1} className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                  {filter === "regressions" ? "No regressions." : "No failing cases."}
                </td>
              </tr>
            )}
            {rows.map((c, row) => {
              const rowRegressed = cols.some((t) => regressedAt(c, t));
              return (
                <tr key={c.id} data-regressed={rowRegressed || undefined}>
                  <th scope="row" className="sticky left-0 z-10 w-[267px] min-w-[267px] max-w-[267px] border-b border-border bg-card px-4 py-2 text-left font-normal">
                    <span className="flex items-center gap-1.5 text-[13px] leading-5 font-medium text-foreground">
                      {c.title}
                    </span>
                    <span className="mt-px flex items-center gap-1.5">
                      <span className="shrink-0 rounded-[4px] border border-border px-1 py-px text-[11px] leading-[16.5px] text-muted-foreground">{ASSERTION_LABEL[c.assertion]}</span>
                      <span className="min-w-0 truncate text-[11.5px] text-muted-foreground">{c.input}</span>
                    </span>
                  </th>
                  {cols.map((t, col) => {
                    const r = statusOf(c, t);
                    const reg = regressedAt(c, t);
                    const key = keyOf(c.id, t.id);
                    return (
                      <td key={t.id} className="border-b border-border p-1">
                        <Cell
                          result={r}
                          regressed={reg}
                          selected={selected === key}
                          label={cellSentence(c, t, r, reg)}
                          row={row}
                          col={col}
                          onOpen={() => setSelected(selected === key ? null : key)}
                          onKeyDown={(e) => move(e, row, col)}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {visible && openCase && openTarget && openResult && (
        <Detail key={selected} c={openCase} t={openTarget} r={openResult} regressed={regressedAt(openCase, openTarget)} onClose={() => setSelected(null)} />
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

export default EvalSuite;
