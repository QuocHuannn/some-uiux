/** @registry part-of="audit-log" */
/**
 * Pure helpers for AuditLog: no React. Times are formatted in one time zone (UTC unless you pass another), so the
 * server and the browser render the same text.
 */

import { dateText } from "@/lib/some-uiux/utils";

export type AuditActorKind = "person" | "api-key" | "system";

export interface AuditActor {
  id: string;
  name: string;
  kind: AuditActorKind;
  /** Shown under the name in the details, and searched. */
  email?: string;
}

export interface AuditChange {
  field: string;
  /** null or undefined: the field had no value (a create). */
  before?: string | null;
  /** null or undefined: the field has no value now (a delete). */
  after?: string | null;
}

export interface AuditEvent {
  id: string;
  at: Date | string | number;
  actor: AuditActor;
  /** Machine name, e.g. "member.role_changed". Shown in the details and searched. */
  action: string;
  /** The words between actor and target: "changed the role of". */
  verb: string;
  /** What was acted on. `type` reads before the name ("member Jonas Berg"); leave it out for a plain name. */
  target: { name: string; type?: string };
  /** Groups events for the Category filter: "Members", "Billing", "Security"... */
  category: string;
  /** A failed attempt (a refused sign-in) reads "Failed" next to it. Default "success". */
  outcome?: "success" | "failure";
  changes?: AuditChange[];
  ip?: string;
  location?: string;
  userAgent?: string;
  requestId?: string;
}

export type AuditPeriod = "24h" | "7d" | "30d" | "all";

export const PERIOD_MS: Record<Exclude<AuditPeriod, "all">, number> = { "24h": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000 };

export const timeOf = (e: Pick<AuditEvent, "at">) => new Date(e.at).getTime();

/** Is the event inside the period that ends at `now`? Events after now (clock skew) count as inside. */
export function inPeriod(e: Pick<AuditEvent, "at">, period: AuditPeriod, now: number): boolean {
  return period === "all" || timeOf(e) >= now - PERIOD_MS[period];
}

/** Does the event match a free-text search? Actor name and email, target, verb, action, category, IP and request id. */
export function matchesSearch(e: AuditEvent, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [e.actor.name, e.actor.email, e.target.name, e.target.type, e.verb, e.action, e.category, e.ip, e.location, e.requestId].some((v) => v?.toLowerCase().includes(q));
}

/** The calendar day of a time in a zone, as "2026-12-04" (sortable, comparable). */
export function dayKey(ms: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ms);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "Today", "Yesterday", then "Monday, November 30" (with the year when it is not the year of `now`). */
export function dayLabel(ms: number, now: number, timeZone: string, locale = "en-US"): string {
  const key = dayKey(ms, timeZone);
  if (key === dayKey(now, timeZone)) return "Today";
  if (key === dayKey(now - 86_400_000, timeZone)) return "Yesterday";
  const sameYear = key.slice(0, 4) === dayKey(now, timeZone).slice(0, 4);
  return new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", month: "long", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) }).format(ms);
}

/** "14:32" in the zone, 24-hour. */
export const clock = (ms: number, timeZone: string) => new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(ms);

/** "Dec 4, 2026, 14:32:05 UTC": the full time for a title or the details. */
export function fullTime(ms: number, timeZone: string, locale = "en-US"): string {
  return dateText(new Intl.DateTimeFormat(locale, { timeZone, month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZoneName: "short" }), ms);
}

/** Events newest first, in runs of one day each. */
export function groupByDay<T extends Pick<AuditEvent, "at">>(events: T[], timeZone: string): { key: string; at: number; events: T[] }[] {
  const out: { key: string; at: number; events: T[] }[] = [];
  for (const e of [...events].sort((a, b) => timeOf(b) - timeOf(a))) {
    const key = dayKey(timeOf(e), timeZone);
    const last = out[out.length - 1];
    if (last?.key === key) last.events.push(e);
    else out.push({ key, at: timeOf(e), events: [e] });
  }
  return out;
}

const cell = (v: string | number | undefined | null) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The events as CSV, one row each, newest first; changes read "field: before -> after; ...". */
export function toCsv(events: AuditEvent[]): string {
  const head = ["Time (ISO)", "Actor", "Actor type", "Action", "Event", "Target type", "Target", "Category", "Outcome", "IP", "Location", "Request ID", "Changes"];
  const rows = [...events]
    .sort((a, b) => timeOf(b) - timeOf(a))
    .map((e) => [
      new Date(timeOf(e)).toISOString(),
      e.actor.name,
      e.actor.kind,
      e.action,
      `${e.actor.name} ${e.verb} ${e.target.type ? `${e.target.type} ` : ""}${e.target.name}`,
      e.target.type,
      e.target.name,
      e.category,
      e.outcome ?? "success",
      e.ip,
      e.location,
      e.requestId,
      (e.changes ?? []).map((c) => `${c.field}: ${c.before ?? "(none)"} -> ${c.after ?? "(none)"}`).join("; "),
    ]);
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** The distinct values of a key, in first-seen order. */
export function distinct<T, K extends string>(items: T[], pick: (item: T) => K | undefined): K[] {
  const out: K[] = [];
  for (const item of items) {
    const v = pick(item);
    if (v !== undefined && !out.includes(v)) out.push(v);
  }
  return out;
}
