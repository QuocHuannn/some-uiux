/** Pure helpers for KPI Drilldown: range windows, period comparison, resampling for morphs, and value text. No React. */

export interface KpiBreakdownRow {
  id: string;
  label: string;
  /** Daily values aligned with the metric's own values (same length, same last day). */
  values: number[];
}

export interface Kpi {
  id: string;
  label: string;
  /** Shorter name for the metric tabs. Default: label. */
  shortLabel?: string;
  /** One line under the figure in the detail: what the metric counts. */
  description?: string;
  /** currency: money with k and M; count: whole numbers; percent: values already in percent (18.5 means 18.5%). */
  unit: "currency" | "count" | "percent";
  /** How a range becomes one figure: the last day (levels such as MRR), the sum (flows such as signups) or the mean. Default "last". */
  aggregate?: "last" | "sum" | "mean";
  /** Down is good news (churn, latency): changes are coloured the other way round. */
  lowerIsBetter?: boolean;
  /** Daily values, oldest first; the last one is the `end` day. A comparison needs the range plus as many days again before it. */
  values: number[];
  /** Rows per breakdown dimension, keyed by the dimension's value. */
  breakdowns?: Record<string, KpiBreakdownRow[]>;
}

export interface Period {
  value: number;
  /** The same figure for the range just before; null when the data does not reach back that far. */
  previous: number | null;
  /** Change against the previous range: a share for currency and count, points for percent. */
  change: number | null;
}

const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);

export function aggregateOf(xs: number[], how: Kpi["aggregate"] = "last"): number {
  if (!xs.length) return 0;
  if (how === "sum") return sum(xs);
  if (how === "mean") return sum(xs) / xs.length;
  return xs[xs.length - 1]!;
}

/** The last `days` values, and the `days` before them (empty when the history is too short). */
export function windows(values: number[], days: number): { now: number[]; before: number[] } {
  const n = values.length;
  const d = Math.max(1, Math.min(days, n));
  return { now: values.slice(n - d), before: n - 2 * d >= 0 ? values.slice(n - 2 * d, n - d) : [] };
}

export function periodOf(values: number[], days: number, kpi: Pick<Kpi, "unit" | "aggregate">): Period {
  const { now, before } = windows(values, days);
  const value = aggregateOf(now, kpi.aggregate);
  if (!before.length) return { value, previous: null, change: null };
  const previous = aggregateOf(before, kpi.aggregate);
  const change = kpi.unit === "percent" ? value - previous : previous !== 0 ? (value - previous) / Math.abs(previous) : null;
  return { value, previous, change };
}

/** Whether a change reads as good, bad or flat for this metric. */
export function changeTone(change: number | null, kpi: Pick<Kpi, "unit" | "lowerIsBetter">): "good" | "bad" | "flat" {
  if (change === null) return "flat";
  const flat = kpi.unit === "percent" ? Math.abs(change) < 0.05 : Math.abs(change) < 0.0005;
  if (flat) return "flat";
  return change > 0 !== Boolean(kpi.lowerIsBetter) ? "good" : "bad";
}

/** `n` evenly spaced samples along the values (straight lines between days), so every range has the same point count and lines can morph. */
export function resample(values: number[], n: number): number[] {
  if (values.length === 0) return Array.from({ length: n }, () => 0);
  if (values.length === 1) return Array.from({ length: n }, () => values[0]!);
  return Array.from({ length: n }, (_, i) => {
    const pos = (i * (values.length - 1)) / (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(values.length - 1, lo + 1);
    return values[lo]! + (values[hi]! - values[lo]!) * (pos - lo);
  });
}

/** Values scaled to 0..1 by their own min and max (a flat series sits in the middle). */
export function normalise(values: number[]): number[] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return values.map((v) => (hi - lo > 1e-9 ? (v - lo) / (hi - lo) : 0.5));
}

const MINUS = "\u2212";

/** A figure as text: £187.5k, 11,088, 2.6%. */
export function formatValue(v: number, unit: Kpi["unit"], currency = "$"): string {
  const a = Math.abs(v);
  const sign = v < 0 ? MINUS : "";
  if (unit === "percent") return `${sign}${a.toFixed(1)}%`;
  if (unit === "count") return `${sign}${a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : Math.round(a).toLocaleString("en-US")}`;
  if (a >= 1e6) return `${sign}${currency}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${sign}${currency}${(a / 1e3).toFixed(1)}k`;
  if (a >= 100) return `${sign}${currency}${Math.round(a).toLocaleString("en-US")}`;
  return `${sign}${currency}${a.toFixed(1)}`;
}

/** +4.1%, −0.3 pts, 0.0 pts. */
export function formatChange(change: number, unit: Kpi["unit"]): string {
  const body = unit === "percent" ? `${Math.abs(change).toFixed(1)} pts` : `${Math.abs(change * 100).toFixed(1)}%`;
  if (Number(body.split(/[ %]/)[0]) === 0) return unit === "percent" ? "0.0 pts" : "0.0%";
  return `${change < 0 ? MINUS : "+"}${body}`;
}

/** The change in words, for screen readers. */
export function changeWords(change: number | null, unit: Kpi["unit"], days: number): string {
  if (change === null) return "no earlier period to compare";
  const amount = unit === "percent" ? `${Math.abs(change).toFixed(1)} points` : `${Math.abs(change * 100).toFixed(1)} percent`;
  if (Number(amount.split(" ")[0]) === 0) return `level with the previous ${days} days`;
  return `${change < 0 ? "down" : "up"} ${amount} on the previous ${days} days`;
}

const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
const longFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });

/** The date `back` days before `end` (YYYY-MM-DD). */
export function dateBefore(end: string, back: number, long = false): string {
  const t = Date.parse(`${end}T00:00:00Z`) - back * 86_400_000;
  return (long ? longFmt : dayFmt).format(t);
}
