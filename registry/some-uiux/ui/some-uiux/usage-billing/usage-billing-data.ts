/** @registry part-of="usage-billing" */
/**
 * Sample billing for UsageBilling (Murmur, a fictional speech-to-text API) and the pure maths behind the card:
 * running totals, the projection, meter states, proration and money text. No React.
 */

export interface BillingCycle {
  /** "April". Days are labelled with its first three letters ("Apr 12"). */
  month: string;
  days: number;
  /** Today, 1-based. */
  today: number;
}

export interface UsageMeter {
  id: string;
  name: string;
  /** Unit after the number, e.g. "h", "GB", "streams". */
  unit: string;
  used: number;
  /** Peak meters (concurrent streams) are not projected to the end of the month. */
  peak?: boolean;
  /** What usage past the limit costs, e.g. "Over the limit: $0.36/h". */
  overage?: string;
  /** Compact numbers ("61.2M") instead of grouped ones. */
  compact?: boolean;
}

export interface BillingPlan {
  id: string;
  name: string;
  /** Monthly price in major units. */
  price: number;
  /** The limit for each meter id. */
  limits: Record<string, number>;
  perks: string[];
}

export interface BudgetRule {
  id: string;
  amount: number;
  email: boolean;
  chat: boolean;
}

export type InvoiceStatus = "paid" | "open" | "failed";

export interface BillingInvoice {
  id: string;
  number: string;
  period: string;
  issued: string;
  amount: number;
  status: InvoiceStatus;
}

export interface BillingCard {
  /** A generic label such as "Card" or "Company card"; no network names needed. */
  label: string;
  last4: string;
  expires: string;
}

export const SAMPLE_CYCLE: BillingCycle = { month: "April", days: 30, today: 17 };

export const SAMPLE_DAILY = [118, 131, 96, 74, 142, 151, 163, 157, 149, 88, 79, 166, 174, 181, 169, 177, 92];

export const SAMPLE_METERS: UsageMeter[] = [
  { id: "audio", name: "Audio transcribed", unit: "h", used: 1842, overage: "Over the limit: $0.36/h" },
  { id: "translation", name: "Translated text", unit: "chars", used: 61_200_000, overage: "Over the limit: $4/M chars", compact: true },
  { id: "streams", name: "Peak live streams", unit: "streams", used: 38, peak: true, overage: "Over the limit: $12/stream" },
  { id: "storage", name: "Archive storage", unit: "GB", used: 412, overage: "Over the limit: $0.02/GB" },
];

export const SAMPLE_PLAN: BillingPlan = {
  id: "growth",
  name: "Growth",
  price: 1200,
  limits: { audio: 2500, translation: 50_000_000, streams: 40, storage: 1000 },
  perks: ["Speaker labels", "Email support"],
};

export const SAMPLE_NEXT_PLAN: BillingPlan = {
  id: "studio",
  name: "Studio",
  price: 2900,
  limits: { audio: 6000, translation: 150_000_000, streams: 120, storage: 4000 },
  perks: ["Custom vocabularies", "Faster support replies", "99.95% uptime"],
};

export const SAMPLE_RULES: BudgetRule[] = [
  { id: "r1", amount: 2500, email: true, chat: false },
  { id: "r2", amount: 4000, email: true, chat: true },
];

export const SAMPLE_INVOICES: BillingInvoice[] = [
  { id: "i4", number: "MUR-2026-031", period: "March", issued: "Apr 1", amount: 4118.2, status: "open" },
  { id: "i3", number: "MUR-2026-022", period: "February", issued: "Mar 1", amount: 3906.75, status: "paid" },
  { id: "i2", number: "MUR-2026-014", period: "January", issued: "Feb 1", amount: 3512.4, status: "failed" },
  { id: "i1", number: "MUR-2025-120", period: "December", issued: "Jan 1", amount: 4402.1, status: "paid" },
];

export const SAMPLE_CARD: BillingCard = { label: "Company card", last4: "0417", expires: "09/28" };

/** Running totals: day i holds everything spent up to and including it. */
export function runningTotals(daily: readonly number[]): number[] {
  let sum = 0;
  return daily.map((d) => (sum += d));
}

/** The estimate: mean daily spend over the most recent week (or fewer days), extended from today's total to the end. */
export function projectTotals(daily: readonly number[], days: number): { perDay: number; total: number; line: number[] } {
  const totals = runningTotals(daily);
  const last = totals[totals.length - 1] ?? 0;
  const window = daily.slice(-7);
  const perDay = window.length ? window.reduce((a, b) => a + b, 0) / window.length : 0;
  const line = Array.from({ length: Math.max(0, days - daily.length) }, (_, i) => last + perDay * (i + 1));
  return { perDay, total: last + perDay * Math.max(0, days - daily.length), line };
}

/** The day a running total first reaches `amount`, past or projected; null if it does not this month. */
export function dayReaching(amount: number, daily: readonly number[], days: number): number | null {
  const totals = runningTotals(daily);
  const past = totals.findIndex((t) => t >= amount);
  if (past >= 0) return past + 1;
  const { line } = projectTotals(daily, days);
  const ahead = line.findIndex((t) => t >= amount);
  return ahead >= 0 ? daily.length + ahead + 1 : null;
}

export type MeterState = "ok" | "near" | "projected-over" | "over";

/** over: past the limit. projected-over: will be at today's pace. near: 80% or more. */
export function meterState(used: number, limit: number, projected: number): MeterState {
  if (limit <= 0) return "ok";
  if (used > limit) return "over";
  if (projected > limit) return "projected-over";
  if (used / limit >= 0.8) return "near";
  return "ok";
}

export function projectMeter(meter: UsageMeter, cycle: BillingCycle): number {
  if (meter.peak) return meter.used;
  return (meter.used / Math.max(1, cycle.today)) * cycle.days;
}

/** What an upgrade costs today: the new plan for the days left, less the unused part of the current one. */
export function prorate(current: BillingPlan, next: BillingPlan, cycle: BillingCycle): { daysLeft: number; nextPart: number; credit: number; due: number } {
  const daysLeft = Math.max(0, cycle.days - cycle.today + 1);
  const share = daysLeft / cycle.days;
  const nextPart = Math.round(next.price * share * 100) / 100;
  const credit = Math.round(current.price * share * 100) / 100;
  return { daysLeft, nextPart, credit, due: Math.max(0, Math.round((nextPart - credit) * 100) / 100) };
}

export function money(n: number, currency: string, locale: string, cents = true): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(n);
}

export function amountOf(n: number, meter: Pick<UsageMeter, "compact" | "unit">, locale: string): string {
  const text = meter.compact ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n) : new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
  return `${text} ${meter.unit}`;
}

/** Rules by amount, low to high. */
export const sortRules = (rules: readonly BudgetRule[]) => [...rules].sort((a, b) => a.amount - b.amount);
