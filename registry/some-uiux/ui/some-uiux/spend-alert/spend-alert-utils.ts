/** @registry part-of="spend-alert" */
/** Pure parts of SpendAlert: the projection, where the alert line crosses, the status, snapping and money text. */

export type SpendAlertChannel = "email" | "chat" | "pager";

export interface SpendAlertConfig {
  /** The monthly budget in major units (2600 = 2,600.00). */
  budget: number;
  /** Alert when spend reaches this percent of the budget, 10 to 100. */
  threshold: number;
  channels: Record<SpendAlertChannel, boolean>;
  /** What happens once spend reaches the budget: keep serving, or pause new work. */
  onLimit: "continue" | "pause";
}

export interface SpendAlertPeriod {
  /** "March". The first three letters date the crossing ("20 Mar"). */
  month: string;
  /** Today, 1-based. */
  day: number;
  /** Days in the period. */
  length: number;
  /** When the period starts over, as text ("1 April"). */
  renews: string;
}

export const DEFAULT_CONFIG: SpendAlertConfig = {
  budget: 2600,
  threshold: 75,
  channels: { email: true, chat: true, pager: false },
  onLimit: "continue",
};

export const MIN_THRESHOLD = 10;
export const MAX_BUDGET = 10_000_000;

/** Spend at the end of the period at today's average daily pace. */
export function projectSpend(spent: number, period: Pick<SpendAlertPeriod, "day" | "length">): number {
  const day = Math.max(1, Math.min(period.day, period.length));
  return (spent / day) * period.length;
}

/** The day the alert line is reached at today's pace, or null when it is reached already or not this period. */
export function crossingDay(spent: number, line: number, period: Pick<SpendAlertPeriod, "day" | "length">): number | null {
  if (spent >= line || spent <= 0) return null;
  const perDay = spent / Math.max(1, period.day);
  const day = Math.ceil(line / perDay);
  return day <= period.length ? Math.max(period.day, day) : null;
}

export type SpendAlertStatus = "calm" | "soon" | "alerting" | "over";

/** calm: the projection stays under the line. soon: it crosses this period. alerting: spend is past the line. over: past the budget. */
export function statusOf(spent: number, projected: number, config: Pick<SpendAlertConfig, "budget" | "threshold">): SpendAlertStatus {
  if (config.budget > 0 && spent >= config.budget) return "over";
  const line = (config.budget * config.threshold) / 100;
  if (spent >= line) return "alerting";
  if (projected >= line) return "soon";
  return "calm";
}

/** While dragging, the thumb sticks to a mark within `reach` percent of it. */
export function snapToMark(value: number, marks: readonly number[], reach = 2): number {
  for (const m of marks) if (Math.abs(value - m) <= reach) return m;
  return value;
}

/** The next mark above (dir 1) or below (dir -1) the value, or the value itself when there is none. */
export function nextMark(value: number, marks: readonly number[], dir: 1 | -1): number {
  const sorted = [...marks].sort((a, b) => a - b);
  const found = dir === 1 ? sorted.find((m) => m > value) : [...sorted].reverse().find((m) => m < value);
  return found ?? value;
}

export const clampThreshold = (v: number) => Math.min(100, Math.max(MIN_THRESHOLD, Math.round(v)));

/** Money in the card's currency; whole units unless `cents`. */
export function money(n: number, currency: string, locale: string, cents = false): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(n);
}

/** "1,950" for the field, digits and group separators only. */
export const plainNumber = (n: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);

/** Reads a typed budget: digits with any separators; null when empty or not a number. */
export function parseBudget(text: string): number | null {
  const digits = text.replace(/[^\d.]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? Math.round(n) : null;
}

/** The budget error, or null when it is fine. */
export function budgetError(budget: number | null): string | null {
  if (budget === null || budget <= 0) return "Enter a budget above zero.";
  if (budget > MAX_BUDGET) return "That is above the largest budget this card takes.";
  return null;
}

export function sameConfig(a: SpendAlertConfig, b: SpendAlertConfig): boolean {
  return a.budget === b.budget && a.threshold === b.threshold && a.onLimit === b.onLimit && a.channels.email === b.channels.email && a.channels.chat === b.channels.chat && a.channels.pager === b.channels.pager;
}

/** "email and chat", "email, chat and the pager". */
export function channelList(channels: Record<SpendAlertChannel, boolean>): string {
  const names = (["email", "chat", "pager"] as const).filter((c) => channels[c]).map((c) => (c === "pager" ? "the pager" : c));
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
