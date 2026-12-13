/** @registry part-of="rate-limit-rules" */
// Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/rateLimit/{RateLimitRulesView.tsx,RateLimitRuleModal.tsx} @9254d10. Modified by some-uiux.

/** Who a rule counts separately: everyone together, each user, each API key, or each value of a request property. */
export type RateScope = "global" | "user" | "key" | "property";
export type RateUnit = "requests" | "tokens" | "cost";

export interface RateLimitRule {
  id: string;
  name: string;
  scope: RateScope;
  /** With scope "property": the property counted per value, e.g. "plan" or "customer_id". */
  property?: string;
  quota: number;
  unit: RateUnit;
  windowSeconds: number;
  enabled: boolean;
  /** The busiest subject in the current window: who is closest to the limit. */
  usage?: { subject: string; used: number } | null;
}

export interface ThrottledRequest {
  id: string;
  /** ISO time. */
  at: string;
  ruleId: string;
  /** Who was throttled: a user id, a key name, a property value, or "everyone". */
  subject: string;
  model: string;
  /** Seconds the caller was told to wait. */
  retryAfter: number;
}

export type RuleDraft = Omit<RateLimitRule, "id" | "usage" | "enabled"> & { id?: string };

export const SCOPES: { value: RateScope; label: string }[] = [
  { value: "global", label: "Everyone together" },
  { value: "user", label: "Each user" },
  { value: "key", label: "Each API key" },
  { value: "property", label: "Each value of a property" },
];

export const UNITS: { value: RateUnit; label: string }[] = [
  { value: "requests", label: "requests" },
  { value: "tokens", label: "tokens" },
  { value: "cost", label: "dollars" },
];

export const GRAINS = [
  { value: "1", label: "seconds" },
  { value: "60", label: "minutes" },
  { value: "3600", label: "hours" },
  { value: "86400", label: "days" },
];

/** Lower runs first: property rules, then per user and per key, then global (one rule applies per request). */
const LEVEL: Record<RateScope, number> = { property: 1, user: 2, key: 2, global: 3 };

/** Rules in the order they are checked: level, then the tightest (lowest quota per second) among the same unit, then name. */
export function sortRules(rules: RateLimitRule[]): RateLimitRule[] {
  return [...rules].sort((a, b) => {
    if (LEVEL[a.scope] !== LEVEL[b.scope]) return LEVEL[a.scope] - LEVEL[b.scope];
    if (a.unit === b.unit) {
      const ra = a.quota / Math.max(1, a.windowSeconds);
      const rb = b.quota / Math.max(1, b.windowSeconds);
      if (ra !== rb) return ra - rb;
    }
    return a.name.localeCompare(b.name);
  });
}

/** "minute", "10 minutes", "36 hours". */
export function windowText(seconds: number): string {
  for (const [size, one] of [
    [86_400, "day"],
    [3_600, "hour"],
    [60, "minute"],
    [1, "second"],
  ] as const) {
    if (seconds >= size && seconds % size === 0) {
      const n = seconds / size;
      return n === 1 ? one : `${n.toLocaleString("en-US")} ${one}s`;
    }
  }
  return `${seconds} seconds`;
}

/** The largest grain that divides the window evenly, for the editor. */
export function grainOf(seconds: number): number {
  return [86_400, 3_600, 60].find((g) => seconds >= g && seconds % g === 0) ?? 1;
}

export function amountText(n: number, unit: RateUnit, locale = "en-US"): string {
  if (unit === "cost") return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const v = n >= 10_000 ? new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n) : n.toLocaleString(locale);
  return `${v} ${unit === "tokens" ? (n === 1 ? "token" : "tokens") : n === 1 ? "request" : "requests"}`;
}

/** "600 requests per minute". */
export const limitText = (r: Pick<RateLimitRule, "quota" | "unit" | "windowSeconds">, locale = "en-US") => {
  const w = windowText(r.windowSeconds);
  return `${amountText(r.quota, r.unit, locale)} ${/^\d/.test(w) ? "every" : "per"} ${w}`;
};

/** "12 s", "6 min", "1 h 48 min". */
export function retryText(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const total = Math.round(seconds / 60);
  if (total < 60) return `${total} min`;
  return total % 60 ? `${Math.floor(total / 60)} h ${total % 60} min` : `${Math.floor(total / 60)} h`;
}

export function scopeText(r: Pick<RateLimitRule, "scope" | "property">): string {
  if (r.scope === "property") return `Per ${r.property || "property"}`;
  return r.scope === "user" ? "Per user" : r.scope === "key" ? "Per API key" : "Global";
}

/** "Each user may send 600 requests per minute." */
export function ruleSentence(r: Pick<RateLimitRule, "scope" | "property" | "quota" | "unit" | "windowSeconds">): string {
  const who = r.scope === "global" ? "Everyone together" : r.scope === "user" ? "Each user" : r.scope === "key" ? "Each API key" : `Each ${r.property || "property"} value`;
  const verb = r.unit === "requests" ? "may send" : r.unit === "tokens" ? "may use" : "may spend";
  return `${who} ${verb} ${limitText(r)}.`;
}

export interface DraftErrors {
  name?: string;
  property?: string;
  quota?: string;
  window?: string;
}

export function validateDraft(d: RuleDraft, taken: string[]): DraftErrors {
  const e: DraftErrors = {};
  const name = d.name.trim();
  if (!name) e.name = "Name the rule, e.g. Free plan per minute.";
  else if (taken.some((t) => t.toLowerCase() === name.toLowerCase())) e.name = "Another rule has this name.";
  if (d.scope === "property" && !/^[A-Za-z][\w-]{0,63}$/.test(d.property ?? "")) e.property = "Letters, digits, - and _, starting with a letter.";
  if (!(d.quota > 0)) e.quota = "Above zero.";
  if (!(d.windowSeconds > 0)) e.window = "Above zero.";
  return e;
}

/**
 * Throttled requests per clock hour for the 24 hours up to `now`, oldest first. The window starts mid-hour (now − 24 h),
 * so the first bucket also holds the part of the hour before it: every request the "in 24 h" counts include is charted.
 */
export function hourly(items: ThrottledRequest[], now: number, timeZone = "UTC"): { hour: string; count: number }[] {
  const end = Math.floor(now / 3_600_000) * 3_600_000;
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  const out = Array.from({ length: 24 }, (_, i) => ({ start: end - (23 - i) * 3_600_000, hour: "", count: 0 }));
  for (const o of out) o.hour = fmt.format(o.start);
  for (const t of items) {
    const at = Date.parse(t.at);
    if (at > now || now - at >= 86_400_000) continue;
    out[Math.max(0, Math.floor((at - out[0]!.start) / 3_600_000))]!.count += 1;
  }
  return out.map(({ hour, count }) => ({ hour, count }));
}
