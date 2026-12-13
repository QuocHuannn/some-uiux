/** @registry part-of="expense-report" */
/* Pure helpers of the expense insight blocks (expense report, spend insights, receipt capture): money and day text, the
   report's policy checks, insight and evidence shapes, citations and receipt fields. Categories come from expense-core
   (expense-parts), so one category list serves every expense block. No DOM, no React. */

// ---------------------------------------------------------------------------------------------------------- money

export interface MoneyOptions {
  currency?: string;
  locale?: string;
  /** Fraction digits. Default 2; 0 for whole amounts. */
  digits?: number;
  /** "always" writes + for money in; "never" drops the sign. Default: only - . */
  sign?: "always" | "never";
}

const formatters = new Map<string, Intl.NumberFormat>();

/** "$142.60", "-$142.60", "+$64.00". Whole currencies (₫) keep their own digits when `digits` is not given. */
export function money(value: number, { currency = "USD", locale = "en-US", digits, sign }: MoneyOptions = {}): string {
  const key = `${locale}|${currency}|${digits ?? "d"}|${sign ?? ""}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      ...(digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      signDisplay: sign === "always" ? "exceptZero" : sign === "never" ? "never" : "negative",
    });
    formatters.set(key, f);
  }
  return f.format(value);
}

/** Whole-unit money, "$2,140". */
export const money0 = (value: number, o: Omit<MoneyOptions, "digits"> = {}) => money(value, { ...o, digits: 0 });

/** "$1.5k" and "$64": whole units, thousands shortened. */
export function moneyCompact(value: number, { currency = "USD", locale = "en-US" }: Pick<MoneyOptions, "currency" | "locale"> = {}): string {
  if (Math.abs(value) < 1000) return money0(Math.round(value), { currency, locale });
  const symbol = new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ?? "";
  return `${symbol}${Number((value / 1000).toFixed(1))}k`;
}

/** Round to a currency's cents. */
export const cents = (v: number) => Math.round(v * 100) / 100;

// ------------------------------------------------------------------------------------------------------------ days

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 19", and "Jan 1, 2027" when the year is not the current one. */
export function shortDate(day: string, today?: string): string {
  const m = MONTHS[+day.slice(5, 7) - 1]!;
  const base = `${m} ${+day.slice(8, 10)}`;
  return today && day.slice(0, 4) === today.slice(0, 4) ? base : today ? `${base}, ${day.slice(0, 4)}` : base;
}

/** "7:00 AM" from "07:00". */
export function clock12(time: string): string {
  const [h = "0", m = "00"] = time.split(":");
  const hh = +h;
  return `${hh % 12 || 12}:${m} ${hh < 12 ? "AM" : "PM"}`;
}

export const pct = (ratio: number) => `${Math.round(ratio * 100)}%`;

// --------------------------------------------------------------------------------------------------- expense report

export type ReportStatus = "draft" | "submitted" | "approved" | "denied" | "paid";

export interface ReportItem {
  id: string;
  merchant: string;
  /** YYYY-MM-DD. */
  date: string;
  amount: number;
  category: string;
  note?: string;
  receipt?: boolean;
  /** The employee's reason for an item over policy. */
  reason?: string;
  /** Already returned by the manager. */
  returned?: boolean;
}

export interface ReportComment {
  id: string;
  author: string;
  /** Already written: "Dec 3, 9:12 AM". */
  at: string;
  text: string;
}

export interface ExpenseReportData {
  title: string;
  period: string;
  employee: string;
  items: ReportItem[];
  status: ReportStatus;
  comments?: ReportComment[];
}

export interface ReportPolicy {
  /** The most a meal may cost. Default 50. */
  mealLimit: number;
  /** Category id the meal limit applies to. Default "meals". */
  mealCategory: string;
  /** Receipts are required above this amount. Default 25. */
  receiptOver: number;
}

export const DEFAULT_POLICY: ReportPolicy = { mealLimit: 50, mealCategory: "meals", receiptOver: 25 };

export type ReportFlag = { kind: "meal"; over: number } | { kind: "receipt" };

/** The policy checks an item fails, in the order a row shows them. */
export function policyFlags(item: Pick<ReportItem, "amount" | "category" | "receipt">, policy: Partial<ReportPolicy> = {}): ReportFlag[] {
  const p = { ...DEFAULT_POLICY, ...policy };
  const flags: ReportFlag[] = [];
  if (item.category === p.mealCategory && item.amount > p.mealLimit) flags.push({ kind: "meal", over: cents(item.amount - p.mealLimit) });
  if (item.receipt === false && item.amount > p.receiptOver) flags.push({ kind: "receipt" });
  return flags;
}

/** What a flag needs from the employee to be settled: a reason for a meal, a receipt for a missing one. */
export const flagSettled = (flag: ReportFlag, item: Pick<ReportItem, "reason" | "receipt">) => (flag.kind === "meal" ? Boolean(item.reason?.trim()) : item.receipt !== false);

/** The items kept after the manager's returns, and what they add up to. */
export function reportTotals(items: readonly ReportItem[], returned: ReadonlySet<string>) {
  const kept = items.filter((i) => !returned.has(i.id));
  return { kept, total: cents(items.reduce((a, i) => a + i.amount, 0)), approved: cents(kept.reduce((a, i) => a + i.amount, 0)) };
}

// ------------------------------------------------------------------------------------------------ spend insights

export type InsightTone = "danger" | "warning" | "info" | "success" | "neutral";

/** A transaction behind an insight or an answer. */
export interface Evidence {
  id: string;
  merchant: string;
  /** YYYY-MM-DD. */
  date: string;
  amount: number;
  category?: string;
  time?: string;
  account?: string;
  note?: string;
  /** A small badge next to the merchant: "New", "Up $4.20", "Duplicate?". */
  tag?: { label: string; tone?: InsightTone };
}

export interface InsightAction {
  id: string;
  label: string;
  /** The main action is dark; the rest are outlined. Default: the first. */
  primary?: boolean;
}

export interface Insight {
  id: string;
  tone: InsightTone;
  kicker: string;
  title: string;
  body: string;
  /** A glyph name for the kicker tile. Default by tone. */
  icon?: string;
  /** The budget bar: spent against a limit with the pace marker at `pace` (0 to 1). */
  meter?: { spent: number; limit: number; pace?: number };
  /** The detail chart: points in order, the last one highlighted. */
  series?: { label: string; points: { x: string; value: number }[] };
  evidence?: Evidence[];
  actions?: InsightAction[];
}

export interface AskAnswer {
  /** Plain text with [1], [2] markers that point at `sources`. */
  text: string;
  sources: Evidence[];
}

/** Text with [n] markers split into plain parts and citations. */
export function splitCitations(text: string): ({ text: string } | { cite: number })[] {
  const out: ({ text: string } | { cite: number })[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[(\d+)\]/g)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ cite: +m[1]! });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// ---------------------------------------------------------------------------------------------- receipt capture

export interface ReceiptField {
  /** "merchant", "date", "total", "category", "account", or your own. */
  key: string;
  label: string;
  /** What the field holds: text, a number for money, an ISO date for a date, a category id. */
  value: string | number;
  /** How it reads in the list. Default: the value. */
  display?: string;
  /** 0 to 1. */
  confidence: number;
  /** Why the agent is unsure: shown in the flag and in the sheet. */
  reason?: string;
  kind?: "text" | "date" | "money" | "category";
  /** The line under the amount in the hero (for the field with key "total"). */
  note?: string;
}

export interface ReceiptStep {
  id: string;
  title: string;
  detail?: string;
  status?: "pending" | "active" | "done" | "failed";
}

export type ReceiptEvent = ({ type: "step" } & ReceiptStep) | { type: "field"; field: ReceiptField };

/** A field is flagged when it is under the threshold or the agent gave a reason. */
export const isFlagged = (f: Pick<ReceiptField, "confidence" | "reason">, threshold = 0.85) => f.confidence < threshold || Boolean(f.reason);

/** "1.7s" from milliseconds. */
export const seconds = (ms: number) => `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
