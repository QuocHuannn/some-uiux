/** Pure helpers for Usage Forecast: the run-rate projection with its likely range, crossings and day labels. No React. */

export interface UsagePrice {
  /** Billed per this many units: 1000 for "per 1k calls". */
  per: number;
  /** Price for each `per` units over the budget. */
  rate: number;
  /** "1k calls". */
  unitLabel: string;
}

export interface UsageMetric {
  id: string;
  /** In the switch: "API calls". */
  label: string;
  /** Plural unit for sentences: "calls", "GB". */
  unit: string;
  /** Cumulative usage at the end of each day of the period so far; the last reading is today. */
  readings: number[];
  /** Starting budget for the period, in units. */
  budget: number;
  /** Range and step of the budget handle. Default: a quarter to twice the starting budget, in fortieths. */
  budgetMin?: number;
  budgetMax?: number;
  budgetStep?: number;
  /** Overage pricing; without it the third figure shows the headroom left at the close. */
  price?: UsagePrice;
  /** Alert thresholds as shares of the budget and whether each is on. Default 50% off, 80% and 100% on. */
  alerts?: { at: number; on: boolean }[];
  /** Units as text: "32.3M", "412 GB". Default: compact number. */
  format?: (n: number) => string;
}

export interface UsagePeriod {
  /** First day of the billing period, as YYYY-MM-DD. */
  start: string;
  /** Days in the period. */
  days: number;
}

export interface Forecast {
  /** Index of today (the last reading). */
  today: number;
  used: number;
  /** Average daily use over the last week of readings. */
  rate: number;
  /** Projected cumulative use for days today..end; index 0 is today. */
  proj: number[];
  lo: number[];
  hi: number[];
  /** First day index at or over the budget, on the projection (or in the readings when already past). */
  cross: { day: number; early: number | null; late: number | null; past: boolean } | null;
}

/** z for an 80% interval: the cone covers four days in five if daily use keeps its recent spread. */
const Z = 1.28;
const WINDOW = 7;

/** Run-rate projection: the mean daily increment over the last week, with a cone that widens with √days. */
export function forecastOf(readings: number[], days: number, budget: number): Forecast {
  const today = Math.max(0, Math.min(readings.length, days) - 1);
  const used = readings[today] ?? 0;
  const inc = readings.slice(0, today + 1).map((v, i) => v - (i === 0 ? 0 : readings[i - 1]!));
  const recent = inc.slice(-WINDOW);
  const rate = recent.length ? recent.reduce((s, v) => s + v, 0) / recent.length : 0;
  const sd = recent.length > 1 ? Math.sqrt(recent.reduce((s, v) => s + (v - rate) ** 2, 0) / (recent.length - 1)) : rate * 0.25;
  const proj: number[] = [];
  const lo: number[] = [];
  const hi: number[] = [];
  for (let k = today; k < days; k++) {
    const ahead = k - today;
    const mid = used + rate * ahead;
    const spread = Z * sd * Math.sqrt(ahead);
    proj.push(mid);
    lo.push(Math.max(used, mid - spread));
    hi.push(mid + spread);
  }
  let cross: Forecast["cross"] = null;
  const past = readings.slice(0, today + 1).findIndex((v) => v >= budget);
  if (budget > 0 && past >= 0) cross = { day: past, early: null, late: null, past: true };
  else if (budget > 0) {
    const first = (xs: number[]) => {
      const i = xs.findIndex((v) => v >= budget);
      return i < 0 ? null : today + i;
    };
    const day = first(proj);
    if (day !== null) cross = { day, early: first(hi), late: first(lo), past: false };
  }
  return { today, used, rate, proj, lo, hi, cross };
}

/** The first day index whose reading reaches `share` of the budget, or null. */
export function reachedDay(readings: number[], budget: number, share: number): number | null {
  const i = readings.findIndex((v) => v >= budget * share);
  return i < 0 ? null : i;
}

/** The first projected day index that reaches `share` of the budget, or null within the period. */
export function expectedDay(f: Forecast, budget: number, share: number): number | null {
  const i = f.proj.findIndex((v) => v >= budget * share);
  return i < 0 ? null : f.today + i;
}

const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
const longFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric" });

/** "Dec 14" for day index `k` of a period starting `start`. */
export function dayLabel(start: string, k: number, long = false): string {
  const t = Date.parse(`${start}T00:00:00Z`) + Math.round(k) * 86_400_000;
  return (long ? longFmt : dayFmt).format(t);
}

/** 1200 -> 1.2k, 32_300_000 -> 32.3M. */
export function compactUnits(v: number): string {
  const a = Math.abs(v);
  const trim = (x: number) => String(Number(x.toFixed(Math.abs(x) < 100 ? 1 : 0)));
  if (a >= 1e9) return `${trim(v / 1e9)}B`;
  if (a >= 1e6) return `${trim(v / 1e6)}M`;
  if (a >= 1e3) return `${trim(v / 1e3)}k`;
  return String(Math.round(v));
}

/** Snaps to the step and keeps inside the range. */
export function snapBudget(v: number, min: number, max: number, step: number): number {
  const s = step > 0 ? Math.round(v / step) * step : v;
  return Math.min(max, Math.max(min, Number(s.toPrecision(12))));
}

/** The handle's range and step: given ones, or a quarter to twice the starting budget in a round step. */
export function budgetRange(m: UsageMetric): { min: number; max: number; step: number } {
  const raw = m.budget / 40;
  const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const f = raw / pow;
  const nice = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
  const step = m.budgetStep ?? nice;
  return { min: m.budgetMin ?? Math.max(step, Math.round((m.budget * 0.25) / step) * step), max: m.budgetMax ?? Math.round((m.budget * 2) / step) * step, step };
}
