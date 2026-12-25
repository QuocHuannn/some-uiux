/** @registry part-of="template-clinic-booking" */
/* The bench as maths, without React: which cushions a day has, which are free, and who sits beside each one. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import { WEEKDAYS, dayRanges, type Weekday, type WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { Appointment, Booked, Closure, Kind, Practice, QuietOption, Service } from "./clinic-booking-data";
import type { Sitter } from "./animals";

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/* ── Days: ISO strings on the practice's calendar ── */

const isoOf = (y: number, mo: number, d: number) => `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function addDaysIso(iso: string, n: number): string {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export const weekdayOf = (iso: string): Weekday => WEEKDAYS[(new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7] ?? "mon";

export function dayLabel(iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  return dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(`${iso}T12:00:00Z`));
}

/** The practice's calendar day and minute of the day at `t`. */
export function clockIn(timeZone: string, t: Date): { day: string; minute: number } {
  const w = wallTime(t, timeZone);
  return { day: isoOf(w.year, w.month, w.day), minute: w.hour * 60 + w.minute };
}

export function instantOf(iso: string, minute: number, timeZone: string): Date {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return zonedInstant(timeZone, y, m, d, Math.floor(minute / 60), minute % 60);
}

export const closureOn = (iso: string, closures: readonly Closure[] = []) => closures.find((c) => iso >= c.from && iso <= c.to);

const MIDNIGHT = 1440;

/** The stretches of a day that these hours cover, earliest first. Hours that run past midnight are cut there, and the rest belongs to the next day. */
export function stretchesOn(hours: readonly WeeklyHoursRange[], day: string, closures?: readonly Closure[]): { from: number; to: number }[] {
  const of = (d: string) => (closureOn(d, closures) ? [] : dayRanges(hours, weekdayOf(d)).map((r) => ({ from: minutes(r.start), to: minutes(r.end) })));
  const tails = of(addDaysIso(day, -1)).filter((r) => r.to < r.from && r.to > 0);
  return [...tails.map((r) => ({ from: 0, to: r.to })), ...of(day).map((r) => (r.to < r.from ? { from: r.from, to: MIDNIGHT } : r))].sort((a, b) => a.from - b.from);
}

/** Whether the desk is open now, until when, or when it opens next. `next` is null when nothing opens for a year. */
export function deskStatus(p: Practice, now: { day: string; minute: number }): { open: true; until: string } | { open: false; next: { day: string; time: string } | null } {
  for (let i = 0; i <= 366; i++) {
    const day = addDaysIso(now.day, i);
    for (const r of stretchesOn(p.hours, day, p.closures)) {
      if (i === 0 && r.to <= now.minute) continue;
      if (i > 0 || r.from > now.minute) return { open: false, next: { day, time: clock(r.from) } };
      const on = r.to === MIDNIGHT ? stretchesOn(p.hours, addDaysIso(day, 1), p.closures).find((x) => x.from === 0) : undefined;
      return { open: true, until: clock(on?.to ?? r.to) };
    }
  }
  return { open: false, next: null };
}

/** Days with the same hours on one line: Mon to Fri 08:30 to 19:00. */
export function hoursLines(hours: readonly WeeklyHoursRange[]): { from: Weekday; to: Weekday; ranges: WeeklyHoursRange[] }[] {
  const out: { from: Weekday; to: Weekday; ranges: WeeklyHoursRange[] }[] = [];
  const key = (r: readonly WeeklyHoursRange[]) => r.map((x) => `${x.start}-${x.end}`).join();
  for (const day of WEEKDAYS) {
    const ranges = dayRanges(hours, day);
    const last = out.at(-1);
    if (last && key(last.ranges) === key(ranges)) last.to = day;
    else out.push({ from: day, to: day, ranges });
  }
  return out;
}

/* ── Benches ── */

/** One stretch of one person's day without a break: a bench with a cushion per unit. */
export interface Bench {
  day: string;
  who: string;
  from: number;
  to: number;
}

export interface Seat {
  day: string;
  who: string;
  /** Minute of the day it starts. */
  at: number;
}

export const sameSeat = (a: Seat | null | undefined, b: Seat | null | undefined) => !!a && !!b && a.day === b.day && a.who === b.who && a.at === b.at;

export const benchesOn = (p: Practice, day: string): Bench[] => p.people.flatMap((person) => stretchesOn(person.hours, day, p.closures).map((r) => ({ day, who: person.id, ...r })));

/** The bench a seat is on, if its person still works then. */
export const benchOf = (p: Practice, s: Seat): Bench | undefined => benchesOn(p, s.day).find((b) => b.who === s.who && s.at >= b.from && s.at < b.to);

/** The appointment that covers a cushion, if any. */
export const sitterAt = (booked: readonly Booked[], b: Bench, at: number) => booked.find((x) => x.day === b.day && x.who === b.who && minutes(x.time) <= at && at < minutes(x.time) + x.minutes);

/** Who sits right before and right after a stretch of cushions on the same bench. */
export function neighbours(booked: readonly Booked[], b: Bench, at: number, length: number): [Booked | undefined, Booked | undefined] {
  return [at > b.from ? sitterAt(booked, b, at - 1) : undefined, at + length < b.to ? sitterAt(booked, b, at + length) : undefined];
}

export type SeatState =
  /** Can be taken. `quiet` is false when a neighbour is one the visitor asked to avoid. */
  | { is: "free"; quiet: boolean }
  /** Empty, but the visit is longer than the gap. */
  | { is: "short" }
  | { is: "taken"; by: Booked }
  | { is: "past" };

/** What a cushion is for a visit of `length` minutes that starts on it. `now` is null before the clock is read. */
export function seatState(booked: readonly Booked[], b: Bench, at: number, length: number, quiet: QuietOption | undefined, now: { day: string; minute: number } | null): SeatState {
  if (now && (b.day < now.day || (b.day === now.day && at <= now.minute))) return { is: "past" };
  const by = sitterAt(booked, b, at);
  if (by) return { is: "taken", by };
  if (at + length > b.to || booked.some((x) => x.day === b.day && x.who === b.who && minutes(x.time) < at + length && minutes(x.time) + x.minutes > at)) return { is: "short" };
  const beside = neighbours(booked, b, at, length).filter((x) => x !== undefined);
  const avoid = quiet?.avoid ?? [];
  return { is: "free", quiet: avoid === "anyone" ? beside.length === 0 : !beside.some((x) => avoid.includes(x.kind)) };
}

export interface Wish {
  service: Service;
  /** A person's id, or "any". */
  person: string;
  quiet?: QuietOption;
}

export const benchesFor = (p: Practice, day: string, w: Pick<Wish, "service" | "person">) => benchesOn(p, day).filter((b) => w.service.who.includes(b.who) && (w.person === "any" || w.person === b.who));

/** Free seats on a day for this wish, earliest first; people in the practice's own order when two start together. */
export function freeSeats(p: Practice, booked: readonly Booked[], day: string, w: Wish, now: { day: string; minute: number } | null): Seat[] {
  const out: Seat[] = [];
  for (const b of benchesFor(p, day, w)) {
    for (let at = b.from; at < b.to; at += p.unit) {
      const s = seatState(booked, b, at, w.service.minutes, w.quiet, now);
      if (s.is === "free" && s.quiet) out.push({ day, who: b.who, at });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Every free seat from today to the end of the book, in order. */
export const allFree = (p: Practice, booked: readonly Booked[], w: Wish, now: { day: string; minute: number }): Seat[] => Array.from({ length: p.daysAhead + 1 }, (_, i) => freeSeats(p, booked, addDaysIso(now.day, i), w, now)).flat();

/** Which drawing stands for an appointment: steady for the same one, and the long dog only where it has two cushions (`long`). */
export function sitterFor(x: Pick<Booked, "day" | "time" | "who">, kind: Kind | undefined, long: boolean): Sitter {
  const all = kind?.sitters ?? ["carrier"];
  if (long && all.includes("dachshund")) return "dachshund";
  const fits = all.filter((s) => s !== "dachshund");
  return fits[(Math.imul(Number(x.day.slice(8)) * 1440 + minutes(x.time) + x.who.length * 97, 2654435761) >>> 16) % fits.length] ?? "carrier";
}

/** An .ics file with the visit in it, made at `made`. The same reference replaces the entry a calendar already has. */
export function calendarFile(p: Practice, a: Appointment, reference: string, label: string, made: Date): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");
  const start = instantOf(a.day, minutes(a.time), p.timeZone);
  const text = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${text(p.name)}//Booking//EN`, "BEGIN:VEVENT", `UID:${reference.replace(/\s+/g, "-")}@${p.email.split("@")[1] ?? "practice"}`, `DTSTAMP:${stamp(made)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + a.minutes * 60000))}`, `SUMMARY:${text(`${a.animal}, ${p.name}`)}`, `LOCATION:${text(p.address.join(", "))}`, `DESCRIPTION:${text(`${label} ${reference}. ${p.phone}`)}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
