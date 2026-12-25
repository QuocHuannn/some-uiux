/** @registry part-of="template-fitness-studio" */
/* The rules of the wall, without React: which classes run on a day, who can still get in, which pass pays, and what a cancellation costs. */
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { dateText } from "@/lib/some-uiux/utils";
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { WEEKDAYS, type Weekday } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { Closure, Occupancy, Pass, Rules, Spot, Studio } from "./fitness-studio-data";

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** "6:30" and "pm", or "18:30" and nothing. */
export function clockParts(time: string, hour12: boolean): { digits: string; half: string } {
  if (!hour12) return { digits: time, half: "" };
  const m = minutes(time);
  const h = Math.floor(m / 60) % 24;
  return { digits: `${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`, half: h < 12 ? "am" : "pm" };
}
export const clock = (time: string, hour12: boolean) => {
  const { digits, half } = clockParts(time, hour12);
  return half ? `${digits} ${half}` : digits;
};
const pad = (n: number) => String(n).padStart(2, "0");
export const timeOf = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

/* ── Days: ISO strings on the studio's calendar ── */

const utc = (iso: string) => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const isoOf = (y: number, mo: number, d: number) => `${y}-${pad(mo)}-${pad(d)}`;
export function addDaysIso(iso: string, n: number): string {
  const t = new Date(utc(iso) + n * 86400000);
  return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
export const weekdayOf = (iso: string): Weekday => WEEKDAYS[(new Date(utc(iso)).getUTCDay() + 6) % 7] ?? "mon";
export const dayLabel = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) =>
  dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso) + 43200000));

/** The studio's calendar day and minute at `t`, and the instant itself. */
export interface Now {
  day: string;
  minute: number;
  at: number;
}
export function nowIn(timeZone: string, t: Date): Now {
  const w = wallTime(t, timeZone);
  return { day: isoOf(w.year, w.month, w.day), minute: w.hour * 60 + w.minute, at: t.getTime() };
}

/* ── Classes ── */

/** One class on one day. */
export interface Session {
  id: string;
  day: string;
  time: string;
  kind: string;
  coach: string;
  minutes: number;
  places: number;
  /** The instant it starts. */
  starts: number;
}

export const closureOn = (iso: string, closures: readonly Closure[] = []) => closures.find((c) => iso >= c.from && iso <= c.to);

export function sessionsOn(s: Studio, day: string): Session[] {
  if (closureOn(day, s.closures)) return [];
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return s.timetable
    .filter((t) => t.day === weekdayOf(day))
    .flatMap((t) => {
      const kind = s.kinds.find((k) => k.id === t.kind);
      if (!kind) return [];
      const at = minutes(t.time);
      return [{ id: `${day}-${t.time}-${t.kind}`, day, time: t.time, kind: t.kind, coach: t.coach, minutes: kind.minutes, places: t.places ?? kind.places, starts: zonedInstant(s.timeZone, y, m, d, Math.floor(at / 60), at % 60).getTime() }];
    })
    .sort((a, b) => a.starts - b.starts);
}

/** When somebody can come: "mon-eve" and so on. Empty means any time. */
export type Free = ReadonlySet<string>;
export function partOf(s: Studio, time: string): string {
  const m = minutes(time);
  return (s.parts.find((p) => m < p.until) ?? s.parts.at(-1))?.id ?? "";
}
export const suits = (s: Studio, x: Pick<Session, "day" | "time">, free: Free) => free.size === 0 || free.has(`${weekdayOf(x.day)}-${partOf(s, x.time)}`);

/** The pencil list moves up until this close to the start. After that nobody on it is called any more. */
export const listOpen = (x: Session, rules: Rules, now: Now) => x.starts - now.at >= rules.listClosesHours * 3600000;

/** started: too late. free: a tab to tear. full: no tab, but the pencil list is open. shut: full, and too close to the start for the list. */
export type SessionState = "started" | "free" | "full" | "shut";
export function sessionState(x: Session, occ: Occupancy | undefined, rules: Rules, now: Now): SessionState {
  if (x.starts <= now.at) return "started";
  if (x.places - (occ?.taken ?? 0) > 0) return "free";
  return listOpen(x, rules, now) ? "full" : "shut";
}

/** The class somebody already goes to, or waits for, that runs at the same time. */
export function clash(sessions: readonly Session[], spots: readonly Spot[], x: Session): Session | undefined {
  const ends = (s: Session) => s.starts + s.minutes * 60000;
  return sessions.find((s) => s.id !== x.id && spots.some((p) => p.session === s.id) && s.starts < ends(x) && x.starts < ends(s));
}

/* ── Passes ── */

export const passWorks = (p: Pass, day: string) => p.until >= day && p.from <= day && (p.left === null || p.left > 0);
/** The pass that pays for a class: one without a count first, then the one that runs out soonest. */
export function passFor(passes: readonly Pass[], day: string): Pass | undefined {
  return passes.filter((p) => passWorks(p, day)).sort((a, b) => Number(a.left !== null) - Number(b.left !== null) || a.until.localeCompare(b.until))[0];
}

/* ── Cancelling ── */

export const freeUntil = (x: Session, rules: Rules) => x.starts - rules.freeHours * 3600000;
/** free: the class goes back on the pass. passed-on: late, but somebody on the list can still be called, so it goes back too. spent: late, and it is used. */
export type CancelKind = "free" | "passed-on" | "spent";
export function cancelKind(x: Session, waiting: number, rules: Rules, now: Now): CancelKind {
  if (now.at <= freeUntil(x, rules)) return "free";
  return waiting > 0 && listOpen(x, rules, now) ? "passed-on" : "spent";
}

/** A steady number from 0 to 1 for a text: the same class always has the same tabs gone. */
export function chance(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
/** Which tabs of a paper are gone: people tear from the middle, and never in order. `mine` is always among them. */
export function tornTabs(id: string, places: number, taken: number, mine: number | null): Set<number> {
  const order = Array.from({ length: places }, (_, i) => i)
    .filter((i) => i !== mine)
    .sort((a, b) => chance(`${id}${a}`) - chance(`${id}${b}`));
  const others = Math.min(order.length, Math.max(0, taken - (mine === null ? 0 : 1)));
  const out = new Set(order.slice(0, others));
  if (mine !== null) out.add(mine);
  return out;
}

export function classEvent(s: Studio, x: Session): CalendarEvent {
  const kind = s.kinds.find((k) => k.id === x.kind);
  return { id: x.id, title: `${kind?.name ?? x.kind}, ${s.name}`, start: new Date(x.starts).toISOString(), end: new Date(x.starts + x.minutes * 60000).toISOString(), timeZone: s.timeZone, location: s.address, description: kind?.bring };
}
