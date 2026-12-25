/** @registry part-of="template-tool-library" */
/* The rules of the shed, without React: when a thing is on its hook, for how long it can go out, when it is late and what that costs. Things only change hands on open days, so every date here is one. */
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { addDays, dayText as formatDay, daysBetween, rangesOn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { Booking, Job, Library, Loan, Member, Thing } from "./tool-library-data";

export { addDays, daysBetween };

/* ── The clock and the open days ── */

export interface Clock {
  day: string;
  minute: number;
}
const two = (n: number) => String(n).padStart(2, "0");
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export function clockIn(zone: string, at: Date): Clock {
  const w = wallTime(at, zone);
  return { day: `${w.year}-${two(w.month)}-${two(w.day)}`, minute: w.hour * 60 + w.minute };
}
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => formatDay(day, locale, opts);

type Hours = Pick<Library, "hours" | "holidays">;
export const isOpenDay = (lib: Hours, day: string) => rangesOn(day, lib).length > 0;
export const opensAt = (lib: Hours, day: string) => rangesOn(day, lib)[0]?.start ?? "";
export const closesAt = (lib: Hours, day: string) => rangesOn(day, lib).at(-1)?.end ?? "";
export const isOpenNow = (lib: Hours, now: Clock) => rangesOn(now.day, lib).some((r) => now.minute >= minutes(r.start) && now.minute < (minutes(r.end) || 1440));
/** Whether the last chance to hand something over on `day` is gone. */
export const isPast = (lib: Hours, day: string, now: Clock) => day < now.day || (day === now.day && now.minute >= (minutes(closesAt(lib, day)) || 1440));

/** Open days from one day to another, both included. */
export function openDays(lib: Hours, from: string, to: string): string[] {
  const out: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) if (isOpenDay(lib, day)) out.push(day);
  return out;
}
export function nextOpen(lib: Hours, after: string): string {
  let day = addDays(after, 1);
  for (let n = 0; n < 120 && !isOpenDay(lib, day); n++) day = addDays(day, 1);
  return day;
}
/** Days something can still be picked up on. */
export const pickDays = (lib: Library, now: Clock) => openDays(lib, now.day, addDays(now.day, lib.ahead)).filter((d) => !isPast(lib, d, now));

/* ── On the hook or not ── */

export interface Shelf {
  lib: Library;
  /** What other people have or have asked for. */
  bookings: readonly Booking[];
  /** The visitor's own things, which leave the hook as well. Pass them through `asHeld` first. */
  mine: readonly Loan[];
}
const active = (l: Loan) => l.state !== "returned";
/** Days a broken thing spends on the mending shelf once it is back. */
const MENDING = 14;
/** Loans with the days they really keep a thing off its hook: a late one until it is handed in, a broken one until it is mended, and one nobody came for not at all. */
export const asHeld = (lib: Library, loans: readonly Loan[], now: Clock): Loan[] =>
  loans.flatMap((l) => {
    const phase = phaseOf(lib, l, now);
    if (phase === "missed") return [];
    const back = phase === "late" ? (l.promised && !isPast(lib, l.promised, now) ? l.promised : (handInDays(lib, now, 1)[0] ?? l.to)) : l.to;
    return [{ ...l, to: l.broken ? addDays(back, MENDING) : back }];
  });
const busy = (s: Shelf, thing: string, day: string, except?: string) =>
  s.bookings.filter((b) => b.thing === thing && day >= b.from && day <= b.to).length + s.mine.filter((l) => l.thing === thing && l.id !== except && day >= l.from && day <= l.to).length;

export const copiesOn = (s: Shelf, thing: Thing, day: string, except?: string) => Math.max(0, thing.copies - busy(s, thing.id, day, except));

/** The last open day a copy picked up on `from` can come back, or null when none can go out: there is none on the hook, or it is wanted again before the next open day. */
export function latestReturn(s: Shelf, thing: Thing, from: string, except?: string): string | null {
  if (!isOpenDay(s.lib, from) || copiesOn(s, thing, from, except) < 1) return null;
  let last: string | null = null;
  for (const day of openDays(s.lib, addDays(from, 1), addDays(from, thing.days))) {
    if (copiesOn(s, thing, day, except) < 1) break;
    last = day;
  }
  return last;
}
/** The first open day from `day` on that it can go out. */
export function nextFree(s: Shelf, thing: Thing, day: string): string | null {
  return openDays(s.lib, day, addDays(day, s.lib.ahead)).find((d) => latestReturn(s, thing, d) !== null) ?? null;
}

/* ── A bag of things that go together ── */

export interface Fit {
  thing: Thing;
  /** The last day it can come back when picked up that day; null when it can't go out then. */
  until: string | null;
  next: string | null;
}
export const fitsOn = (s: Shelf, things: readonly Thing[], from: string): Fit[] => things.map((thing) => ({ thing, until: latestReturn(s, thing, from), next: nextFree(s, thing, from) }));

/** Days they can all come back on, when they are all picked up on `from`. */
export function returnDays(s: Shelf, things: readonly Thing[], from: string): string[] {
  const untils = things.map((t) => latestReturn(s, t, from));
  if (!untils.length || untils.some((u) => !u)) return [];
  return openDays(s.lib, addDays(from, 1), untils.reduce<string>((a, u) => (u! < a ? u! : a), untils[0]!));
}
/** The first day from `from` on that all of them can go out together. */
export const nextTogether = (s: Shelf, things: readonly Thing[], from: string): string | null => openDays(s.lib, from, addDays(from, s.lib.ahead)).find((d) => things.every((t) => latestReturn(s, t, d) !== null)) ?? null;

/** Things somebody has or has asked for at any time in those days. */
export const heldDuring = (held: readonly Loan[], from: string, to: string) => held.filter((l) => active(l) && l.from <= to && l.to >= from).length;

/* ── A loan ── */

export type Phase = "reserved" | "today" | "missed" | "out" | "due" | "late" | "returned";
export function phaseOf(lib: Library, l: Loan, now: Clock): Phase {
  if (l.state === "returned") return "returned";
  if (l.state === "reserved") return isPast(lib, l.from, now) ? "missed" : l.from === now.day ? "today" : "reserved";
  return isPast(lib, l.to, now) ? "late" : l.to === now.day ? "due" : "out";
}

/** Open days that have ended since it was due, and what they cost. A broken thing costs nothing for being late. */
export function lateFee(lib: Library, l: Loan, now: Clock): { days: number; fee: number } {
  if (phaseOf(lib, l, now) !== "late" || l.broken) return { days: 0, fee: 0 };
  const days = openDays(lib, addDays(l.to, 1), now.day).filter((d) => isPast(lib, d, now)).length;
  return { days, fee: Math.min(days * lib.late.perDay, lib.late.most) };
}

export type Renewal = { to: string } | { why: "wanted"; day: string } | { why: "often" | "late" | "broken" | "closed" };
/** A new last day, counted from the old one, or why there is none. */
export function renewal(s: Shelf, l: Loan, now: Clock): Renewal {
  const thing = s.lib.things.find((t) => t.id === l.thing);
  if (!thing || l.broken) return { why: "broken" };
  if (phaseOf(s.lib, l, now) === "late") return { why: "late" };
  if (l.renewed >= s.lib.renewals) return { why: "often" };
  let to: string | null = null;
  for (const day of openDays(s.lib, addDays(l.to, 1), addDays(l.to, thing.days))) {
    if (copiesOn(s, thing, day, l.id) < 1) return to ? { to } : { why: "wanted", day };
    to = day;
  }
  return to ? { to } : { why: "closed" };
}

/** The next days it could be handed in, today included while the door is still open. */
export const handInDays = (lib: Library, now: Clock, count = 4) => openDays(lib, now.day, addDays(now.day, 60)).filter((d) => !isPast(lib, d, now)).slice(0, count);

/* ── Finding ── */

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
/** Things and jobs for what somebody typed: every word has to start a word somewhere. */
export function search(lib: Library, text: string): { things: Thing[]; jobs: Job[] } {
  const words = plain(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !["the", "to", "my", "for", "and", "an", "want", "need", "some"].includes(w));
  if (!words.length) return { things: [], jobs: [] };
  const hit = (hay: string) => {
    const parts = plain(hay).split(/[^\p{L}\p{N}]+/u);
    // "shelves" should still find "shelf": the first four letters of a long word are enough.
    return words.every((w) => parts.some((p) => p.startsWith(w) || (w.length > 4 && p.length > 3 && p.startsWith(w.slice(0, 4)))));
  };
  return { things: lib.things.filter((t) => hit(`${t.name} ${t.label ?? ""} ${t.words ?? ""}`)), jobs: lib.jobs.filter((j) => hit(j.name)) };
}

/* ── Money at the counter ── */

export interface Line {
  id: string;
  label: string;
  sum: number;
}
export function counterSum(lib: Library, buy: readonly string[], member: Member | null, tier: string | null, owed = 0): { lines: Line[]; total: number } {
  const lines: Line[] = [];
  const joining = !member && lib.tiers.find((t) => t.id === tier);
  if (joining) lines.push({ id: "card", label: `A year’s card, ${joining.name.toLowerCase()}`, sum: joining.price });
  const seen = new Set<string>();
  for (const j of lib.jobs) for (const b of j.buy) if (buy.includes(b.id) && !seen.has(b.id)) {
    seen.add(b.id);
    lines.push({ id: b.id, label: b.name, sum: b.price });
  }
  if (owed) lines.push({ id: "late", label: "Late days until now", sum: owed });
  return { lines, total: lines.reduce((a, l) => a + l.sum, 0) };
}

export function dueEvent(lib: Library, loans: readonly Loan[]): CalendarEvent[] {
  const things = loans.map((l) => lib.things.find((t) => t.id === l.thing)?.name ?? l.thing).join(", ");
  const l = loans[0];
  if (!l) return [];
  const at = (day: string) => ({ start: `${day}T${opensAt(lib, day)}`, end: `${day}T${closesAt(lib, day)}`, timeZone: lib.timeZone, location: `${lib.name}, ${lib.address}` });
  return [
    { id: `${l.id}-pick-up`, title: `Pick up: ${things}`, ...at(l.from), remind: 120 },
    { id: `${l.id}-back`, title: `Bring back: ${things}`, ...at(l.to), remind: 24 * 60 },
  ];
}
