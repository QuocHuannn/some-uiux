/** @registry part-of="provider-keys" */
import { dateText } from "@/lib/some-uiux/utils";

export interface ModelProvider {
  id: string;
  /** Shown on the row: "Arcwell". */
  name: string;
  /** Two letters for the mark. Default: the first two letters of the name. */
  monogram?: string;
  /** What this provider's keys start with ("arc-"); a pasted key that does not is refused with a hint. */
  keyPrefix?: string;
}

export type KeyStatus = "ok" | "failing" | "untested";

export interface ProviderKey {
  id: string;
  providerId: string;
  /** "Production". */
  name: string;
  /** The start of the key as shown, e.g. "arc-". */
  prefix: string;
  /** The last 4 characters. The full key never reaches the browser after it is added. */
  last4: string;
  /** Where it may be used: "All projects", "Production"… */
  scope: string;
  /** A monthly cap on what this key may spend, and what it has spent this month. */
  limit?: { amount: number; spent: number } | null;
  /** ISO time of the last request, or null for never. */
  lastUsed?: string | null;
  status?: KeyStatus;
  /** Why the last test failed, e.g. "401: the provider revoked this key". */
  statusMessage?: string;
}

export type ProxyLimitKind = "cost" | "requests";
export type LimitWindow = "minute" | "hour" | "day" | "month";

export interface ProxyLimit {
  kind: ProxyLimitKind;
  /** Money (cost) or a count (requests) allowed per window. */
  quota: number;
  /** Used in the current window. */
  used: number;
  window: LimitWindow;
}

export interface ProxyKey {
  id: string;
  name: string;
  /** The provider key its requests run on. */
  providerKeyId: string;
  last4: string;
  limits: ProxyLimit[];
  createdBy: string;
  lastUsed?: string | null;
}

export interface NewProviderKey {
  providerId: string;
  name: string;
  key: string;
  scope: string;
  monthlyLimit: number | null;
}

export interface NewProxyKey {
  name: string;
  providerKeyId: string;
  limits: Omit<ProxyLimit, "used">[];
}

export interface KeyTestResult {
  ok: boolean;
  latencyMs?: number;
  message?: string;
}

// Adapted from Helicone/helicone (Apache-2.0, © 2023 Helicone Inc) web/components/templates/vault/{limitsCell.tsx,createProxyKeyModal.tsx} @9254d10. Modified by some-uiux.

export const WINDOWS: { value: LimitWindow; label: string }[] = [
  { value: "minute", label: "per minute" },
  { value: "hour", label: "per hour" },
  { value: "day", label: "per day" },
  { value: "month", label: "per month" },
];

export const monogramOf = (p: Pick<ModelProvider, "name" | "monogram">) => (p.monogram ?? p.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2)).slice(0, 2);

/** "arc-…9f2a": the start and the last 4 characters, never more. */
export const maskKey = (prefix: string, last4: string) => `${prefix}…${last4}`;

/** The shown start of a pasted key: up to its first separator, at most 8 characters. */
export function keyPrefix(key: string): string {
  const m = /^[A-Za-z0-9]{1,7}[-_]/.exec(key);
  return m ? m[0] : key.slice(0, 3);
}

/** Why a pasted key is refused, or null. */
export function keyError(key: string, provider?: ModelProvider): string | null {
  const k = key.trim();
  if (!k) return "Paste the key from the provider's console.";
  if (/\s/.test(k)) return "Keys have no spaces. Check that the whole key was copied.";
  if (provider?.keyPrefix && !k.startsWith(provider.keyPrefix)) return `${provider.name} keys start with ${provider.keyPrefix}`;
  if (k.length < 20) return "That is too short for a key. Check that the whole key was copied.";
  return null;
}

/** "2 min ago", "5 h ago", "3 days ago", then the date ("Dec 5"). Relative forms are lower case so they read inside a sentence: "Used 2 min ago". */
export function timeAgo(iso: string | null | undefined, now: number, locale = "en-US", timeZone = "UTC"): string {
  if (!iso) return "never";
  const ms = now - Date.parse(iso);
  if (ms < 60_000) return "just now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)} min ago`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)} h ago`;
  if (ms < 7 * 86_400_000) {
    const d = Math.floor(ms / 86_400_000);
    return `${d} ${d === 1 ? "day" : "days"} ago`;
  }
  return dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone }), Date.parse(iso));
}

/** The currency's symbol as the locale writes it ("$", "€", "CHF"), for the prefix of money fields. */
export function currencySymbol(currency = "USD", locale = "en-US"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")?.value ?? currency;
}

export function money(n: number, currency = "USD", locale = "en-US"): string {
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(n);
}

/** "$38.20 of $50 per day", "820 of 1,000 requests per hour". */
export function limitText(l: Pick<ProxyLimit, "kind" | "quota" | "used" | "window">, currency = "USD", locale = "en-US"): string {
  const per = WINDOWS.find((w) => w.value === l.window)?.label ?? "";
  return l.kind === "cost"
    ? `${money(l.used, currency, locale)} of ${money(l.quota, currency, locale)} ${per}`
    : `${l.used.toLocaleString(locale)} of ${l.quota.toLocaleString(locale)} requests ${per}`;
}
