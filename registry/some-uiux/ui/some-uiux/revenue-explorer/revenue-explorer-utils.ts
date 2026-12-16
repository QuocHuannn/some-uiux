/** Pure helpers for Revenue Explorer: month labels, window summaries against the previous window, and money text. No React. */

export interface RevenueMonth {
  /** The month as YYYY-MM. */
  month: string;
  /** MRR at the end of the month. */
  mrr: number;
  /** MRR added by new customers in the month. */
  new: number;
  /** MRR added by existing customers upgrading. */
  expansion: number;
  /** MRR lost to cancellations and downgrades, as a positive number. */
  churn: number;
}

export type RevenueSeries = "new" | "expansion" | "churn";
export const SERIES: RevenueSeries[] = ["new", "expansion", "churn"];
export const SERIES_LABEL: Record<RevenueSeries, string> = { new: "New", expansion: "Expansion", churn: "Churned" };

/** An inclusive window of month indexes. */
export type RevenueWindow = [number, number];

const parse = (m: string) => {
  const [y = "1970", mo = "1"] = m.split("-");
  return Date.UTC(Number(y), Number(mo) - 1, 1);
};
const shortFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short" });
const yearFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" });
const longFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

/** "Mar", "Mar 2026" or "March 2026". */
export function monthLabel(m: string, style: "short" | "year" | "long" = "short"): string {
  const t = parse(m);
  return (style === "short" ? shortFmt : style === "year" ? yearFmt : longFmt).format(t);
}

/** Keeps a window inside the data and at least two months wide. */
export function clampWindow([a, b]: RevenueWindow, n: number): RevenueWindow {
  if (n < 2) return [0, Math.max(0, n - 1)];
  let lo = Math.round(Math.min(a, b));
  let hi = Math.round(Math.max(a, b));
  if (hi - lo < 1) hi = lo + 1;
  if (hi > n - 1) {
    lo -= hi - (n - 1);
    hi = n - 1;
  }
  if (lo < 0) {
    hi = Math.min(n - 1, hi - lo);
    lo = 0;
  }
  return [lo, hi];
}

/** The last `months` months (all of them for "all"). */
export function presetWindow(preset: string, n: number): RevenueWindow {
  if (preset === "all") return [0, Math.max(0, n - 1)];
  return clampWindow([n - Number(preset), n - 1], n);
}

export interface WindowSummary {
  mrr: number;
  /** Growth of MRR from the end of the month before the window (or the first month when there is none). */
  growth: number;
  /** The month MRR growth is measured from. */
  since: string;
  netNew: number;
  /** Net new per month against the previous window of the same length; null without enough history. */
  netNewChange: number | null;
  churnRate: number;
  /** Change in points (a share, 0.0005 = 0.05 pts); null without enough history. */
  churnRateChange: number | null;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : 0);

function stats(months: RevenueMonth[], a: number, b: number) {
  const slice = months.slice(a, b + 1);
  const net = avg(slice.map((m) => m.new + m.expansion - m.churn));
  const churn = avg(slice.map((m, i) => {
    const before = months[a + i - 1]?.mrr ?? m.mrr - m.new - m.expansion + m.churn;
    return before > 0 ? m.churn / before : 0;
  }));
  return { net, churn };
}

export function summarize(months: RevenueMonth[], [a, b]: RevenueWindow): WindowSummary {
  const end = months[b]!;
  const base = months[a - 1] ?? months[a]!;
  const now = stats(months, a, b);
  const len = b - a + 1;
  const prev = a - len >= 0 ? stats(months, a - len, a - 1) : null;
  return {
    mrr: end.mrr,
    growth: base.mrr > 0 ? (end.mrr - base.mrr) / base.mrr : 0,
    since: base.month,
    netNew: now.net,
    netNewChange: prev && prev.net !== 0 ? (now.net - prev.net) / Math.abs(prev.net) : null,
    churnRate: now.churn,
    churnRateChange: prev ? now.churn - prev.churn : null,
  };
}

const MINUS = "\u2212";

/** $3.14M, $104.7k, $940. */
export function money(v: number, currency = "$"): string {
  const a = Math.abs(v);
  const sign = v < 0 ? MINUS : "";
  if (a >= 1e6) return `${sign}${currency}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}${currency}${(a / 1e3).toFixed(1)}k`;
  return `${sign}${currency}${Math.round(a)}`;
}

/** Axis labels: $100k, $1.2M, $0. */
export function axisMoney(v: number, currency = "$"): string {
  const a = Math.abs(v);
  const sign = v < 0 ? MINUS : "";
  if (a >= 1e6) return `${sign}${currency}${Number((a / 1e6).toFixed(1))}M`;
  if (a >= 1e3) return `${sign}${currency}${Number((a / 1e3).toFixed(0))}k`;
  return `${sign}${currency}${Math.round(a)}`;
}

/** +66.7%, −5.7%. */
export const signedPct = (share: number, digits = 1) => `${share < 0 ? MINUS : "+"}${Math.abs(share * 100).toFixed(digits)}%`;
/** +0.05 pts, −0.18 pts. */
export const signedPts = (share: number) => `${share < 0 ? MINUS : "+"}${Math.abs(share * 100).toFixed(2)} pts`;
