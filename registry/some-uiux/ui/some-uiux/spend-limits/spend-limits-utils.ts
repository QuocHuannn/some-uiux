/** @registry part-of="spend-limits" */
/** "hard": refuse new requests at the limit. "notify": alert only, keep running. "none": no limit. */
export type SpendLimitMode = "hard" | "notify" | "none";

export interface SpendLimitConfig {
  mode: SpendLimitMode;
  /** The monthly limit in the currency's units. Ignored when mode is "none". */
  amount: number | null;
  /** Hard stop only: also cancel agent runs that are in flight when the limit is hit. */
  cancelInFlight: boolean;
  /** Alert thresholds: percents of the limit (1 to 100) with a limit, amounts of money with mode "none". */
  alerts: number[];
  /** Addresses that get the alerts. */
  emails: string[];
  /** An https URL that gets a POST per alert, or "". */
  webhook: string;
}

export interface ProjectSpend {
  id: string;
  name: string;
  /** Spend this period. */
  spend: number;
  /** The project's own monthly limit, or null for none (the workspace limit still applies). */
  limit: number | null;
}

export interface SpendLimitResolution {
  action: "raise" | "remove";
  /** The new limit, with action "raise". */
  amount?: number;
  /** What happens to requests that queued while the limit held. */
  queued: "run" | "drop";
}

// Adapted from triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/components/billing/{billingLimitFormat.ts,billingAlertsFormat.ts} @0df2f58. Modified by some-uiux.

export const MAX_ALERTS = 5;
export const MAX_PERCENT = 100;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isPercentMode = (mode: SpendLimitMode) => mode !== "none";

/** Whole currency units under 10,000, cents only when the value has them. */
export function money(value: number, currency = "USD", locale = "en-US"): string {
  const whole = Math.abs(value - Math.round(value)) < 0.005;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(value);
}

/** The currency's symbol as the locale writes it ("$", "€", "CHF"), for the prefix of money fields. */
export function currencySymbol(currency = "USD", locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;
}

/** Money of a threshold given in percent of a limit. */
export const percentToAmount = (pct: number, limit: number) => Math.round(((pct / 100) * limit) * 100) / 100;

/**
 * A limit a little above where spend is now, so resolving it leaves room for the rest of the month:
 * the largest of spend + 25%, the old limit + 50 and the old limit + 25%, rounded up to the next 50.
 */
export function suggestedLimit(spend: number, limit: number | null): number {
  const candidates = [spend * 1.25];
  if (limit != null) candidates.push(limit + 50, limit * 1.25);
  return Math.ceil(Math.max(...candidates) / 50) * 50;
}

/**
 * Alerts carried across a mode change: percents become amounts of the old limit when the limit goes away, and amounts
 * become percents of the new limit when one is set (rounded, clamped to 1-100, duplicates dropped).
 */
export function convertAlerts(alerts: number[], from: SpendLimitMode, to: SpendLimitMode, amount: number | null): number[] {
  if (isPercentMode(from) === isPercentMode(to)) return alerts;
  if (!amount || amount <= 0) return isPercentMode(to) ? [50, 80, 100] : [];
  const next = isPercentMode(to)
    ? alerts.map((v) => Math.min(MAX_PERCENT, Math.max(1, Math.round((v / amount) * 100))))
    : alerts.map((p) => percentToAmount(p, amount));
  return [...new Set(next)].sort((a, b) => a - b);
}

export const sameList = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export function configsEqual(a: SpendLimitConfig, b: SpendLimitConfig): boolean {
  return (
    a.mode === b.mode &&
    (a.mode === "none" || a.amount === b.amount) &&
    (a.mode !== "hard" || a.cancelInFlight === b.cancelInFlight) &&
    sameList([...a.alerts].sort((x, y) => x - y), [...b.alerts].sort((x, y) => x - y)) &&
    sameList(a.emails, b.emails) &&
    a.webhook.trim() === b.webhook.trim()
  );
}

export interface SpendLimitErrors {
  amount?: string;
  alerts: (string | undefined)[];
  channels?: string;
  webhook?: string;
}

export const emailError = (tag: string) => (EMAIL.test(tag) ? null : "Not an email address");

/** Field errors of a draft; `ok` when it can be saved. */
export function validateConfig(config: SpendLimitConfig): SpendLimitErrors & { ok: boolean } {
  const errors: SpendLimitErrors = { alerts: [] };
  if (config.mode !== "none" && !(config.amount != null && config.amount > 0)) errors.amount = "Enter a limit above zero.";
  const seen = new Map<number, number>();
  config.alerts.forEach((v, i) => {
    if (!Number.isFinite(v) || v <= 0) errors.alerts[i] = isPercentMode(config.mode) ? "Enter a percent from 1 to 100." : "Enter an amount above zero.";
    else if (isPercentMode(config.mode) && v > MAX_PERCENT) errors.alerts[i] = "Enter a percent from 1 to 100.";
    else if (seen.has(v)) errors.alerts[i] = "This threshold is already set.";
    seen.set(v, i);
  });
  const hook = config.webhook.trim();
  if (hook && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(hook)) errors.webhook = "Use an https:// URL.";
  if (config.alerts.length > 0 && config.emails.length === 0 && !hook) errors.channels = "Add an email or a webhook to send alerts to.";
  const ok = !errors.amount && errors.alerts.every((e) => !e) && !errors.webhook && !errors.channels;
  return { ...errors, ok };
}

/** Share of `value` in `max`, 0-100. */
export const share = (value: number, max: number) => (max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0);
