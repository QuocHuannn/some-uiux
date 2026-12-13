/**
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/evaluations/progression-chart/{grouping.ts,
 * use-progression-points.ts} @95cc998f7ea7 and promptfoo/promptfoo (MIT, © Promptfoo 2025)
 * src/app/src/pages/eval/components/FilterModeSelector.tsx @0e8c772a9af6. Modified by some-uiux.
 *
 * Pure helpers for ExperimentCompare: run summaries, per-case change against a baseline, value and delta formats, and
 * the progression series grouped by a run tag.
 */
import type { ChartDatum, ChartSeries } from "@/components/ui/some-uiux/chart/chart";

export type MetricFormat = "percent" | "score" | "ms" | "usd" | "number";

/** A score every case gets. The pass rate is built in under the key "pass". */
export interface ExperimentMetric {
  key: string;
  label: string;
  /** Default "score" (0 to 1, two decimals). */
  format?: MetricFormat;
  /** Default true. False for latency, cost. */
  higherIsBetter?: boolean;
}

export interface ExperimentRun {
  id: string;
  name: string;
  /** ISO time; the progression runs in this order. */
  createdAt: string;
  /** What the run varied: model, prompt version, branch. The chart can group by any key. */
  tags?: Record<string, string>;
}

export interface CaseResult {
  output: string;
  pass: boolean;
  /** By metric key. */
  scores?: Record<string, number>;
  /** The call failed; shown instead of the output. */
  error?: string;
}

export interface ExperimentCase {
  id: string;
  title?: string;
  input: string;
  expected?: string;
  /** By run id. A run without a result for the case shows a gap. */
  results: Record<string, CaseResult>;
}

export type CaseChange = "regressed" | "improved" | "changed" | "same" | "missing";

export const PASS: ExperimentMetric = { key: "pass", label: "Pass rate", format: "percent" };

/** The value of a metric on one result: 1 or 0 for the pass rate. */
export function resultValue(r: CaseResult | undefined, key: string): number | undefined {
  if (!r || r.error) return key === PASS.key && r ? 0 : undefined;
  if (key === PASS.key) return r.pass ? 1 : 0;
  return r.scores?.[key];
}

/** The mean of a metric over the cases a run has results for. */
export function runSummary(runId: string, cases: ExperimentCase[], key: string): number | undefined {
  let sum = 0;
  let n = 0;
  for (const c of cases) {
    const v = resultValue(c.results[runId], key);
    if (v !== undefined) {
      sum += v;
      n++;
    }
  }
  return n ? sum / n : undefined;
}

/**
 * How a case moved from the baseline to another run: a pass that now fails (or the reverse) first, then a score on
 * `metric` that moved more than `tolerance`, then different output text.
 */
export function caseChange(base: CaseResult | undefined, other: CaseResult | undefined, metric: ExperimentMetric, tolerance: number): CaseChange {
  if (!base || !other) return "missing";
  const bPass = base.pass && !base.error;
  const oPass = other.pass && !other.error;
  if (bPass && !oPass) return "regressed";
  if (!bPass && oPass) return "improved";
  if (metric.key !== PASS.key) {
    const a = resultValue(base, metric.key);
    const b = resultValue(other, metric.key);
    if (a !== undefined && b !== undefined && Math.abs(b - a) > tolerance) return (b > a) === (metric.higherIsBetter ?? true) ? "improved" : "regressed";
  }
  return base.output.trim() !== other.output.trim() || base.error !== other.error ? "changed" : "same";
}

export function formatValue(m: ExperimentMetric, v: number | undefined): string {
  if (v === undefined || Number.isNaN(v)) return "—";
  switch (m.format ?? "score") {
    case "percent":
      return `${(v * 100).toFixed(v === 1 || v === 0 ? 0 : 1)}%`;
    case "ms":
      return v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`;
    case "usd":
      return v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`;
    case "number":
      return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(v);
    default:
      return v.toFixed(2);
  }
}

/** "+4.2 pts", "−0.06", "+120 ms": the signed change in the metric's unit. Percent moves read in points. */
export function formatDelta(m: ExperimentMetric, d: number): string {
  const sign = d > 0 ? "+" : d < 0 ? "−" : "±";
  const a = Math.abs(d);
  switch (m.format ?? "score") {
    case "percent":
      return `${sign}${(a * 100).toFixed(1)} pts`;
    case "ms":
      return `${sign}${a >= 1000 ? `${(a / 1000).toFixed(2)} s` : `${Math.round(a)} ms`}`;
    case "usd":
      return `${sign}$${small(a, a < 0.01 ? 4 : 3)}`;
    case "number":
      return `${sign}${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(a)}`;
    default:
      return `${sign}${small(a, 2)}`;
  }
}

/** Fixed decimals, or one significant digit when that would round a real change to zero ("0.004", not "0.00"). */
function small(a: number, digits: number): string {
  const fixed = a.toFixed(digits);
  return a > 0 && Number(fixed) === 0 ? String(Number(a.toPrecision(1))) : fixed;
}

/** Whether moving from a to b is better for the metric. */
export const isBetter = (m: ExperimentMetric, a: number, b: number) => (m.higherIsBetter ?? true ? b > a : b < a);

/** Every tag key the runs use, sorted. */
export function tagKeys(runs: ExperimentRun[]): string[] {
  return [...new Set(runs.flatMap((r) => Object.keys(r.tags ?? {})))].sort();
}

const byTime = (a: ExperimentRun, b: ExperimentRun) => a.createdAt.localeCompare(b.createdAt);

/**
 * Data for the progression chart. Without `groupBy` one line runs through every run in time order. With it each tag
 * value is a line over its own runs (1st, 2nd, 3rd run of that group), so groups compare by how they improved.
 */
export function progression(runs: ExperimentRun[], cases: ExperimentCase[], metric: ExperimentMetric, groupBy: string | null): { data: ChartDatum[]; series: ChartSeries[]; x: string; runIds: string[] } {
  const sorted = [...runs].sort(byTime);
  if (!groupBy) {
    return {
      x: "run",
      data: sorted.map((r) => ({ run: r.name, value: runSummary(r.id, cases, metric.key) ?? null })),
      series: [{ key: "value", label: metric.label }],
      runIds: sorted.map((r) => r.id),
    };
  }
  const groups = new Map<string, ExperimentRun[]>();
  for (const r of sorted) {
    const g = r.tags?.[groupBy] ?? "(none)";
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  const names = [...groups.keys()].sort((a, b) => (a === "(none)" ? 1 : b === "(none)" ? -1 : a.localeCompare(b, undefined, { numeric: true })));
  const longest = Math.max(0, ...[...groups.values()].map((g) => g.length));
  const data: ChartDatum[] = Array.from({ length: longest }, (_, i) => {
    const row: ChartDatum = { run: `Run ${i + 1}` };
    names.forEach((n, gi) => {
      const r = groups.get(n)![i];
      row[`g${gi}`] = r ? (runSummary(r.id, cases, metric.key) ?? null) : null;
    });
    return row;
  });
  return { x: "run", data, series: names.map((n, gi) => ({ key: `g${gi}`, label: n })), runIds: [] };
}

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/** "Dec 9", the same on the server and in every browser. */
export const formatDay = (iso: string) => DATE.format(new Date(iso));
