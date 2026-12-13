import type { ReactNode } from "react";

export type CalcBilling = "monthly" | "yearly";
export type CalcMode = "seats" | "usage";

export interface CalcTier {
  /** From this many seats every seat costs `price`. */
  from: number;
  price: number;
}

export interface CalcPlan {
  id: string;
  name: ReactNode;
  description?: ReactNode;
  /** Per seat per month. */
  seatPrice: number;
  /** A fraction (0.2 is 20 percent) off the seat price when billed yearly. */
  yearlyDiscount?: number;
  /** The most seats the plan takes. */
  seatCap?: number;
  /** Volume pricing. */
  tiers?: CalcTier[];
  /** Usage mode: usage included each month. */
  included?: number;
  /** Usage mode: price of each block (`metric.per`) over the included usage. */
  overageRate?: number;
  features?: ReactNode[];
}

export interface CalcMetric {
  label: string;
  unit: string;
  min: number;
  max: number;
  step?: number;
  scale?: "linear" | "log";
  /** The block the overage rate is for, e.g. 1000 for a price per 1,000 runs. */
  per?: number;
  default?: number;
}

export interface CalcSeats {
  min?: number;
  max?: number;
  default?: number;
  label?: string;
  singular?: string;
  plural?: string;
}

export interface CalcState {
  seats: number;
  usage: number;
  billing: CalcBilling;
}

export interface CalcResult extends CalcState {
  planId: string | null;
  /** What is billed for the period on the selected plan, or null when no plan takes the seats. */
  total: number | null;
  fits: boolean;
}

export interface Quote {
  /** Seat price per seat per month after tier and yearly discount. */
  unit: number;
  seats: number;
  overageUnits: number;
  overage: number;
  /** Per month. */
  monthly: number;
  fits: boolean;
}

/** The seat price for a seat count: the last tier reached, else the plan's price, then the yearly discount. */
export function seatUnit(plan: CalcPlan, seats: number, billing: CalcBilling): number {
  const tier = [...(plan.tiers ?? [])].sort((a, b) => a.from - b.from).filter((t) => seats >= t.from).pop();
  const list = tier ? tier.price : plan.seatPrice;
  return billing === "yearly" ? list * (1 - (plan.yearlyDiscount ?? 0)) : list;
}

export function quote(plan: CalcPlan, s: CalcState, mode: CalcMode, metric?: CalcMetric): Quote {
  const unit = seatUnit(plan, s.seats, s.billing);
  const over = mode === "usage" && metric ? Math.max(0, s.usage - (plan.included ?? 0)) : 0;
  const overage = metric ? (over / (metric.per ?? 1)) * (plan.overageRate ?? 0) : 0;
  return { unit, seats: unit * s.seats, overageUnits: over, overage, monthly: unit * s.seats + overage, fits: plan.seatCap === undefined || s.seats <= plan.seatCap };
}

/** The cheapest monthly total among the plans that take the seats; the first listed on a tie. */
export function recommend(plans: CalcPlan[], s: CalcState, mode: CalcMode, metric?: CalcMetric): string | null {
  let best: { id: string; total: number } | null = null;
  for (const p of plans) {
    const q = quote(p, s, mode, metric);
    if (q.fits && (!best || q.monthly < best.total - 1e-9)) best = { id: p.id, total: q.monthly };
  }
  return best?.id ?? null;
}

/** The yearly saving: twelve months of the discount on the list seat price. */
export function yearlySaving(plan: CalcPlan, seats: number): number {
  const tier = [...(plan.tiers ?? [])].sort((a, b) => a.from - b.from).filter((t) => seats >= t.from).pop();
  return seats * (tier ? tier.price : plan.seatPrice) * (plan.yearlyDiscount ?? 0) * 12;
}

const ROUND = [1, 1.5, 2, 3, 4, 5, 6, 8];

/** Round numbers on a log scale: 1, 1.5, 2, 3, 4, 5, 6, 8 times a power of ten. */
export function roundSteps(min: number, max: number): number[] {
  const out: number[] = [];
  const start = Math.floor(Math.log10(Math.max(min, 1e-9)));
  for (let k = start; Math.pow(10, k) <= max; k++) for (const m of ROUND) {
    const v = Number((m * Math.pow(10, k)).toPrecision(12));
    if (v >= min && v <= max) out.push(v);
  }
  if (out[0] !== min) out.unshift(min);
  if (out[out.length - 1] !== max) out.push(max);
  return out;
}

export function toFraction(v: number, min: number, max: number, scale: "linear" | "log"): number {
  const c = Math.min(max, Math.max(min, v));
  if (max === min) return 0;
  return scale === "log" ? Math.log(c / min) / Math.log(max / min) : (c - min) / (max - min);
}

export function fromFraction(f: number, min: number, max: number, step: number, scale: "linear" | "log"): number {
  const x = Math.min(1, Math.max(0, f));
  if (scale === "log") {
    const raw = min * Math.pow(max / min, x);
    const steps = roundSteps(min, max);
    return steps.reduce((a, b) => (Math.abs(Math.log(b / raw)) < Math.abs(Math.log(a / raw)) ? b : a));
  }
  const n = Math.round((min + x * (max - min) - min) / step);
  return Math.min(max, Math.max(min, Number((min + n * step).toPrecision(12))));
}

/** The next value a key press reaches: one step (a round number on a log scale), or a page of them. */
export function stepValue(v: number, dir: 1 | -1, page: boolean, min: number, max: number, step: number, scale: "linear" | "log"): number {
  if (scale === "log") {
    const steps = roundSteps(min, max);
    let i = dir > 0 ? steps.findIndex((s) => s > v + 1e-9) : steps.map((s) => s < v - 1e-9).lastIndexOf(true);
    if (i < 0) i = dir > 0 ? steps.length - 1 : 0;
    const idx = Math.min(steps.length - 1, Math.max(0, i + (page ? dir * 7 : 0)));
    return steps[idx];
  }
  return Math.min(max, Math.max(min, Number((v + dir * step * (page ? 10 : 1)).toPrecision(12))));
}

/** "12,000", "1.5k", "2m" → a number; null when it is not one. */
export function parseTyped(text: string): number | null {
  const m = /^\s*([\d.,]+)\s*([kmb]?)\s*$/i.exec(text);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  const mult = { "": 1, k: 1e3, m: 1e6, b: 1e9 }[m[2].toLowerCase() as "" | "k" | "m" | "b"];
  return n * mult;
}

export interface Tick {
  value: number;
  planId: string;
  /** The first tick sits at the start and has no dot. */
  first: boolean;
}

/** Where the recommended plan changes along a slider (`at(v)` gives the state with the slider at v). */
export function scanTicks(values: number[], planAt: (v: number) => string | null): Tick[] {
  const ticks: Tick[] = [];
  let last: string | null = null;
  values.forEach((v, i) => {
    const id = planAt(v);
    if (id && id !== last) ticks.push({ value: v, planId: id, first: i === 0 });
    if (id) last = id;
  });
  return ticks;
}

export function range(min: number, max: number, step: number): number[] {
  const n = Math.floor((max - min) / step);
  const stride = n > 4000 ? Math.ceil(n / 4000) : 1;
  const out: number[] = [];
  for (let i = 0; i <= n; i += stride) out.push(Number((min + i * step).toPrecision(12)));
  return out;
}

export function money(n: number, currency = "USD", locale = "en-US"): string {
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(whole ? Math.round(n) : n);
}

export function count(n: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n);
}
