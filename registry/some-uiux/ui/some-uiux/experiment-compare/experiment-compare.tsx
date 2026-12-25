"use client";
/**
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/evaluations/progression-chart/{index.tsx,
 * combined-chart.tsx,group-by-controls.tsx,grouped-trend-chart.tsx} @95cc998f7ea7 and promptfoo/promptfoo
 * (MIT, © Promptfoo 2025) src/app/src/pages/eval/components/{ResultsTable.tsx,FilterModeSelector.tsx} @0e8c772a9af6.
 * Modified by some-uiux.
 *
 * ExperimentCompare: eval runs side by side against a baseline. Metric deltas, a progression chart across runs that
 * can be grouped by a run tag, and a per-case grid with every changed cell marked and a filter for regressions only.
 */
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import {
  PASS,
  caseChange,
  formatDay,
  formatDelta,
  formatValue,
  isBetter,
  progression,
  resultValue,
  runSummary,
  tagKeys,
  type CaseChange,
  type CaseResult,
  type ExperimentCase,
  type ExperimentMetric,
  type ExperimentRun,
} from "./experiment-compare-utils";

export * from "./experiment-compare-utils";

export interface ExperimentCompareProps {
  runs: ExperimentRun[];
  cases: ExperimentCase[];
  /** Scores every case gets. The pass rate is always first. */
  metrics?: ExperimentMetric[];
  /** The run the others are measured against. Pass it to control it. */
  baseline?: string;
  /** Or let the block keep it. Default: the oldest run. */
  defaultBaseline?: string;
  onBaselineChange?: (runId: string) => void;
  /** The runs compared with the baseline (up to three). Pass them to control them. */
  compared?: string[];
  /** Or let the block keep them. Default: the newest run. */
  defaultCompared?: string[];
  onComparedChange?: (runIds: string[]) => void;
  /** The metric a case's score change is judged on. Default: the first of `metrics`, else the pass rate. */
  caseMetric?: string;
  /** How far a case score may move before it counts as better or worse. Default 0.05. */
  tolerance?: number;
  /** The heading. Default "Experiment". */
  title?: string;
  className?: string;
}

type Filter = "all" | "regressed" | "improved" | "changed";
const MAX = 3;

const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Layers = () => (
  <svg {...S}>
    <path d="m8 2.5 5.5 3L8 8.5l-5.5-3L8 2.5ZM2.5 8.25 8 11.25l5.5-3M2.5 11 8 14l5.5-3" />
  </svg>
);
const SearchGlyph = () => (
  <svg {...S}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
);
const Up = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9.5v-7M3 5.5l3-3 3 3" />
  </svg>
);
const Down = () => (
  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 2.5v7M3 6.5l3 3 3-3" />
  </svg>
);
const PassMark = ({ pass }: { pass: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={pass ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
    {pass ? <path d="m3.5 8.5 3 3 6-7" /> : <path d="m4.5 4.5 7 7m0-7-7 7" />}
  </svg>
);

const CHANGE: Record<Exclude<CaseChange, "same" | "missing">, { label: string; cell: string; ink: string }> = {
  regressed: { label: "Regressed", cell: "bg-red-500/[0.07] dark:bg-red-400/[0.1]", ink: "text-red-700 dark:text-red-300" },
  improved: { label: "Improved", cell: "bg-emerald-500/[0.07] dark:bg-emerald-400/[0.1]", ink: "text-emerald-700 dark:text-emerald-300" },
  changed: { label: "Changed", cell: "bg-amber-500/[0.07] dark:bg-amber-400/[0.08]", ink: "text-amber-800 dark:text-amber-300" },
};

function Delta({ m, from, to }: { m: ExperimentMetric; from?: number; to?: number }) {
  if (from === undefined || to === undefined) return <span className="text-muted-foreground">—</span>;
  if (Math.abs(to - from) < 1e-9) return <span className="text-muted-foreground">no change</span>;
  const good = isBetter(m, from, to);
  return (
    <span className={cn("inline-flex items-center gap-0.5 tabular-nums", good ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
      {to > from ? <Up /> : <Down />}
      {formatDelta(m, to - from)}
      <span className="sr-only">{good ? " better" : " worse"}</span>
    </span>
  );
}

export function ExperimentCompare({ runs, cases, metrics = [], baseline: baselineProp, defaultBaseline, onBaselineChange, compared: comparedProp, defaultCompared, onComparedChange, caseMetric, tolerance = 0.05, title = "Experiment", className }: ExperimentCompareProps) {
  const uid = useId();
  const byTime = useMemo(() => [...runs].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [runs]);
  // The oldest run is the baseline and the newest is compared once they are there, which can be after mount. A run that
  // comes later does not take their place.
  const [ownBase, setOwnBase] = useState(defaultBaseline);
  const baseId = baselineProp ?? ownBase ?? byTime[0]?.id ?? "";
  const [ownCmp, setOwnCmp] = useState(defaultCompared);
  const comparedRaw = useMemo(() => comparedProp ?? ownCmp ?? byTime.slice(1).slice(-1).map((r) => r.id), [comparedProp, ownCmp, byTime]);
  if (byTime.length > 1 && (!ownBase || !ownCmp)) {
    setOwnBase(ownBase || byTime[0]!.id);
    setOwnCmp(ownCmp ?? [byTime[byTime.length - 1]!.id]);
  }
  const comparedIds = useMemo(() => comparedRaw.filter((id) => id !== baseId && runs.some((r) => r.id === id)).slice(0, MAX), [comparedRaw, baseId, runs]);
  const allMetrics = useMemo(() => [PASS, ...metrics.filter((m) => m.key !== PASS.key)], [metrics]);
  const judge = allMetrics.find((m) => m.key === caseMetric) ?? metrics[0] ?? PASS;
  const [pickedMetric, setChartMetric] = useState("");
  if (!pickedMetric && metrics.length) setChartMetric(judge.key);
  const chartMetric = allMetrics.some((m) => m.key === pickedMetric) ? pickedMetric : judge.key;
  const keys = useMemo(() => tagKeys(runs), [runs]);
  const [groupBy, setGroupBy] = useState<string>("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  // Run names do not fit under the chart on a phone; there the axis shows each run's date.
  const [narrow, setNarrow] = useState(false);
  const base = runs.find((r) => r.id === baseId);
  const drawn = !!base; // without runs there is nothing to measure: measure once they come
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setNarrow((e?.contentRect.width ?? 0) < 640));
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const others = comparedIds.map((id) => runs.find((r) => r.id === id)!).filter(Boolean);

  const setBase = (id: string) => {
    if (baselineProp === undefined) setOwnBase(id);
    onBaselineChange?.(id);
    setAnnounce(`Baseline: ${runs.find((r) => r.id === id)?.name ?? id}.`);
  };
  const setCompared = (ids: string[]) => {
    if (comparedProp === undefined) setOwnCmp(ids);
    onComparedChange?.(ids);
  };
  const toggleRun = (id: string) => {
    const on = comparedIds.includes(id);
    if (!on && comparedIds.length >= MAX) {
      setAnnounce(`Up to ${MAX} runs can be compared. Remove one first.`);
      return;
    }
    const next = on ? comparedIds.filter((x) => x !== id) : [...comparedIds, id];
    setCompared(next);
    setAnnounce(`${on ? "Removed" : "Added"} ${runs.find((r) => r.id === id)?.name ?? id}.`);
  };

  const summaries = useMemo(() => {
    const out: Record<string, Record<string, number | undefined>> = {};
    for (const r of runs) out[r.id] = Object.fromEntries(allMetrics.map((m) => [m.key, runSummary(r.id, cases, m.key)]));
    return out;
  }, [runs, cases, allMetrics]);

  /** Per case and compared run, how it moved from the baseline. */
  const changes = useMemo(() => {
    const out = new Map<string, Record<string, CaseChange>>();
    for (const c of cases) out.set(c.id, Object.fromEntries(comparedIds.map((id) => [id, caseChange(c.results[baseId], c.results[id], judge, tolerance)])));
    return out;
  }, [cases, baseId, comparedIds, judge, tolerance]);

  const counts = useMemo(() => {
    const n = { all: cases.length, regressed: 0, improved: 0, changed: 0 };
    for (const c of cases) {
      const ch = Object.values(changes.get(c.id) ?? {});
      if (ch.includes("regressed")) n.regressed++;
      if (ch.includes("improved")) n.improved++;
      if (ch.some((x) => x !== "same" && x !== "missing")) n.changed++;
    }
    return n;
  }, [cases, changes]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      const ch = Object.values(changes.get(c.id) ?? {});
      if (filter === "regressed" && !ch.includes("regressed")) return false;
      if (filter === "improved" && !ch.includes("improved")) return false;
      if (filter === "changed" && !ch.some((x) => x !== "same" && x !== "missing")) return false;
      if (!q) return true;
      return [c.title ?? "", c.input, c.expected ?? "", ...Object.values(c.results).map((r) => r.output)].some((t) => t.toLowerCase().includes(q));
    });
  }, [cases, changes, filter, query]);

  const cm = allMetrics.find((m) => m.key === chartMetric) ?? PASS;
  const prog = useMemo(() => progression(runs, cases, cm, groupBy || null), [runs, cases, cm, groupBy]);

  if (!base) return <div className={cn("grid place-items-center rounded-[14px] border bg-card p-8 text-[13px] text-muted-foreground", className)}>No runs to compare yet.</div>;

  const runItems: MenuItem[] = byTime
    .filter((r) => r.id !== baseId)
    .reverse()
    .map((r) => ({
      id: r.id,
      kind: "checkbox",
      checked: comparedIds.includes(r.id),
      keepOpen: true,
      label: r.name,
      description: [formatDay(r.createdAt), ...Object.values(r.tags ?? {})].join(" · "),
      disabled: !comparedIds.includes(r.id) && comparedIds.length >= MAX,
    }));

  const cell = (r: CaseResult | undefined, change: CaseChange | undefined, clamp: boolean) => {
    if (!r) return <span className="text-muted-foreground">No result</span>;
    const v = judge.key === PASS.key ? undefined : resultValue(r, judge.key);
    const mark = change && change !== "same" && change !== "missing" ? CHANGE[change] : null;
    return (
      <div className="flex flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
          <span className="inline-flex items-center gap-1">
            <PassMark pass={r.pass && !r.error} />
            <span className={r.pass && !r.error ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>{r.error ? "Error" : r.pass ? "Pass" : "Fail"}</span>
          </span>
          {v !== undefined ? (
            <span className="text-muted-foreground tabular-nums">
              {judge.label} {formatValue(judge, v)}
            </span>
          ) : null}
          {mark ? <span className={cn("font-medium", mark.ink)}>{mark.label}</span> : null}
        </span>
        <span className={cn("text-[13px] leading-snug", r.error && "text-red-700 dark:text-red-300", clamp && "line-clamp-3")}>{r.error ?? r.output}</span>
      </div>
    );
  };

  const metricCards = allMetrics.map((m) => {
    const b = summaries[baseId]?.[m.key];
    return (
      <div key={m.key} className="flex min-w-0 flex-col gap-2 rounded-[12px] border bg-card px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12.5px] font-medium">{m.label}</span>
          <span className="text-[11.5px] text-muted-foreground">{m.higherIsBetter === false ? "lower is better" : "higher is better"}</span>
        </div>
        <dl className="m-0 flex flex-col gap-1.5 text-[12.5px]">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="min-w-0 truncate text-muted-foreground">
              {base.name} <span className="text-[11.5px]">(baseline)</span>
            </dt>
            <dd className="m-0 font-semibold tabular-nums">{formatValue(m, b)}</dd>
          </div>
          {others.map((r) => (
            <div key={r.id} className="flex items-baseline justify-between gap-2">
              <dt className="min-w-0 truncate">{r.name}</dt>
              <dd className="m-0 flex items-baseline gap-2">
                <span className="text-[12px]">
                  <Delta m={m} from={b} to={summaries[r.id]?.[m.key]} />
                </span>
                <span className="font-semibold tabular-nums">{formatValue(m, summaries[r.id]?.[m.key])}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  });

  return (
    <div ref={rootRef} className={cn("@container/xc relative flex min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3.5 py-2.5">
        <h2 className="m-0 text-[14px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[12.5px] text-muted-foreground tabular-nums">
          {cases.length} cases · {runs.length} runs
        </span>
        <span className="flex-1" />
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${uid}-base`} className="text-[12.5px] text-muted-foreground">
            Baseline
          </label>
          <Select id={`${uid}-base`} size="sm" className="w-auto min-w-36" value={baseId} onChange={(e) => setBase(e.target.value)} options={[...byTime].reverse().map((r) => ({ value: r.id, label: r.name }))} />
          <Menu
            aria-label="Runs to compare"
            align="end"
            items={runItems}
            onSelect={(item) => toggleRun(item.id)}
            header={<p className="m-0 px-2.5 pt-1.5 pb-1 text-[12px] text-muted-foreground">Compare with the baseline (up to {MAX})</p>}
            trigger={
              <Button variant="secondary" size="sm" icon={<Layers />}>
                {others.length ? `${others.length} compared` : "Compare"}
              </Button>
            }
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))] px-3.5 py-4">
        {!others.length ? <p className="m-0 text-[13px] text-muted-foreground">Pick runs to compare with {base.name} from Compare.</p> : null}
        <div className="grid grid-cols-1 gap-2.5 @xl/xc:grid-cols-2 @4xl/xc:grid-cols-4">{metricCards}</div>

        <section aria-labelledby={`${uid}-prog`} className="rounded-[12px] border bg-card px-3.5 pt-3 pb-2">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 id={`${uid}-prog`} className="m-0 text-[13px] font-semibold">
              Across runs
            </h3>
            <span className="flex-1" />
            <Select size="sm" aria-label="Metric" className="w-auto min-w-32" value={chartMetric} onChange={(e) => setChartMetric(e.target.value)} options={allMetrics.map((m) => ({ value: m.key, label: m.label }))} />
            {keys.length ? (
              <SegmentedControl
                aria-label="Group runs by"
                size="sm"
                value={groupBy}
                onValueChange={setGroupBy}
                options={[{ value: "", label: "All runs" }, ...keys.map((k) => ({ value: k, label: `By ${k}` }))]}
              />
            ) : null}
          </div>
          <Chart
            type="line"
            label={groupBy ? `${cm.label} of each ${groupBy}, run by run` : `${cm.label} across runs`}
            data={prog.data}
            x={prog.x}
            series={prog.series}
            height={200}
            endDot
            format={(v) => formatValue(cm, v)}
            formatX={
              narrow && !groupBy
                ? (x) => {
                    const at = runs.find((r) => r.name === x)?.createdAt;
                    return at ? formatDay(at) : x;
                  }
                : undefined
            }
            onSelect={groupBy ? undefined : (i) => prog.runIds[i] && prog.runIds[i] !== baseId && toggleRun(prog.runIds[i]!)}
          />
          {!groupBy ? <p className="m-0 mt-1 text-[12px] text-muted-foreground">Select a point to add that run to the comparison or take it out.</p> : null}
        </section>
      </div>

      <section aria-labelledby={`${uid}-cases`} className="flex min-w-0 flex-col border-t">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5">
          <h3 id={`${uid}-cases`} className="m-0 text-[13px] font-semibold">
            Cases
          </h3>
          <span className="flex-1" />
          <SegmentedControl
            aria-label="Show cases"
            size="sm"
            value={filter}
            onValueChange={(v) => setFilter(v as Filter)}
            options={[
              { value: "all", label: `All ${counts.all}` },
              { value: "regressed", label: `Regressed ${counts.regressed}` },
              { value: "improved", label: `Improved ${counts.improved}` },
              { value: "changed", label: `Changed ${counts.changed}` },
            ]}
          />
          <Input size="sm" type="search" aria-label="Search cases" placeholder="Search" icon={<SearchGlyph />} value={query} onChange={(e) => setQuery(e.target.value)} className="w-full @2xl/xc:w-52" />
        </div>
        <div className="relative overflow-x-auto border-t">
          <table className="w-full min-w-max border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">
              Each case in the baseline and the compared runs. {shown.length} of {cases.length} shown.
            </caption>
            <thead>
              <tr className="text-left text-[12px] text-muted-foreground">
                <th scope="col" className="sticky left-0 z-[1] w-[11rem] border-b bg-card px-3.5 py-2 font-medium @2xl/xc:w-[15rem]">
                  Case
                </th>
                {[base, ...others].map((r, i) => (
                  <th key={r.id} scope="col" className="w-[19rem] min-w-[15rem] border-b px-3 py-2 font-medium">
                    <span className="text-foreground">{r.name}</span>
                    {i === 0 ? <span> · baseline</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const ch = changes.get(c.id) ?? {};
                const expanded = open.includes(c.id);
                return (
                  <Fragment key={c.id}>
                    <tr className="align-top">
                      <th scope="row" className="sticky left-0 z-[1] w-[11rem] border-b bg-card px-3.5 py-2.5 text-left font-normal @2xl/xc:w-[15rem]">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`${uid}-x-${c.id}`}
                          onClick={() => setOpen((o) => (o.includes(c.id) ? o.filter((x) => x !== c.id) : [...o, c.id]))}
                          className="-mx-1 flex w-[calc(100%+0.5rem)] cursor-pointer flex-col items-start gap-0.5 rounded-[7px] px-1 py-0.5 text-left outline-none focus-visible:[box-shadow:0_0_0_2px_var(--ring)]"
                        >
                          <span className="text-[13px] font-medium">{c.title ?? c.input}</span>
                          <span className={cn("text-[12px] text-muted-foreground", expanded ? "" : "line-clamp-2")}>{c.input}</span>
                        </button>
                      </th>
                      {[base, ...others].map((r, i) => {
                        const change = i === 0 ? undefined : ch[r.id];
                        const mark = change && change !== "same" && change !== "missing" ? CHANGE[change] : null;
                        return (
                          <td key={r.id} className={cn("border-b px-3 py-2.5", mark?.cell)}>
                            {cell(c.results[r.id], change, !expanded)}
                          </td>
                        );
                      })}
                    </tr>
                    {expanded ? (
                      <tr id={`${uid}-x-${c.id}`}>
                        <td colSpan={others.length + 2} className="border-b bg-muted/30 px-3.5 py-3">
                          <dl className="m-0 grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[12.5px]">
                            <dt className="text-muted-foreground">Input</dt>
                            <dd className="m-0 whitespace-pre-wrap">{c.input}</dd>
                            {c.expected ? (
                              <>
                                <dt className="text-muted-foreground">Expected</dt>
                                <dd className="m-0 whitespace-pre-wrap">{c.expected}</dd>
                              </>
                            ) : null}
                            {allMetrics.slice(1).map((m) => (
                              <Fragment key={m.key}>
                                <dt className="text-muted-foreground">{m.label}</dt>
                                <dd className="m-0 flex flex-wrap gap-x-3 tabular-nums">
                                  {[base, ...others].map((r) => (
                                    <span key={r.id}>
                                      {r.name}: {formatValue(m, resultValue(c.results[r.id], m.key))}
                                    </span>
                                  ))}
                                </dd>
                              </Fragment>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {!shown.length ? (
            <p className="m-0 px-3.5 py-8 text-center text-[13px] text-muted-foreground">
              {filter === "regressed" && !query.trim() ? "Nothing regressed against the baseline." : "No case matches."}
            </p>
          ) : null}
        </div>
      </section>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
