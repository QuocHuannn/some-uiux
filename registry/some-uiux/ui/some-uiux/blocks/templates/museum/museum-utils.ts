/** @registry part-of="template-museum" */
/* The rules of the ticket desk, without React: which times a day has, who fits into one, what a party pays, and what can still be changed. */
import { wallTime } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import { rangesOn } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import type { DayPlaces, Event, Exhibition, Museum, Party, Slot, Visit } from "./museum-data";

/* ── Days and minutes, on the museum's clock ── */

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const utc = (day: string) => {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000);
export const weekdayOf = (day: string) => new Date(utc(day)).getUTCDay();
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(day)));

export interface Clock {
  day: string;
  minute: number;
}
export function clockIn(timeZone: string, at: Date): Clock {
  const w = wallTime(at, timeZone);
  return { day: `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`, minute: w.hour * 60 + w.minute };
}

/* ── What a day is like ── */

/** First opening and last closing, or null on a day the museum is shut. */
export function openOn(m: Pick<Museum, "hours" | "holidays">, day: string): { from: number; to: number } | null {
  const ranges = rangesOn(day, m);
  const first = ranges[0];
  const last = ranges.at(-1);
  return first && last ? { from: minutes(first.start), to: minutes(last.end) || 1440 } : null;
}

/** The times to come in: one every so many minutes, the last one well before the doors shut. */
export function slotsOn(m: Pick<Museum, "hours" | "holidays" | "entry">, day: string): string[] {
  return rangesOn(day, m).flatMap((r) => {
    const out: string[] = [];
    for (let t = minutes(r.start); t <= (minutes(r.end) || 1440) - m.entry.last; t += m.entry.every) out.push(clock(t));
    return out;
  });
}

export const nthOf = (day: string) => Math.ceil(Number(day.slice(8)) / 7);
export const isFree = (m: Pick<Museum, "free">, day: string) => !!m.free && weekdayOf(day) === m.free.weekday && nthOf(day) === m.free.nth;

export const eventsOn = (m: Museum, day: string): Event[] => {
  const open = openOn(m, day);
  if (!open) return [];
  // A short day before a holiday drops what would run past closing.
  return m.events.filter((e) => e.weekdays.includes(weekdayOf(day)) && (!e.nth || e.nth.includes(nthOf(day))) && minutes(e.time) >= open.from && minutes(e.time) + e.minutes <= open.to).sort((a, b) => minutes(a.time) - minutes(b.time));
};

/** Both ends included. "MM-DD" repeats every year and may run across New Year. */
export function runsOn(x: Exhibition, day: string): boolean {
  if (x.from.length > 5) return day >= x.from && day <= x.to;
  const d = day.slice(5);
  return x.from <= x.to ? d >= x.from && d <= x.to : d >= x.from || d <= x.to;
}
/** The day it closes, as an ISO day, counted from a day it is on. */
export function lastDay(x: Exhibition, day: string): string {
  if (x.to.length > 5) return x.to;
  const y = Number(day.slice(0, 4));
  return `${day.slice(5) <= x.to ? y : y + 1}-${x.to}`;
}

/* ── Who fits ── */

export const partySize = (p: Party) => Object.values(p).reduce((a, n) => a + n, 0);
const membersIn = (m: Pick<Museum, "tickets">, p: Party) => m.tickets.reduce((a, t) => a + (t.member ? (p[t.id] ?? 0) : 0), 0);
/** Members use the places kept for them first, and the public ones after that. */
export function needs(m: Pick<Museum, "tickets">, p: Party, slot: Pick<Slot, "held">): number {
  const members = membersIn(m, p);
  return partySize(p) - members + Math.max(0, members - slot.held);
}
export const fits = (m: Pick<Museum, "tickets">, p: Party, slot: Slot) => needs(m, p, slot) <= slot.left;

/** gone: that half hour is over. full: nothing for anybody. members: only kept places. short: some, but not for this party. */
export type SlotState = "gone" | "full" | "members" | "short" | "open";
export function slotState(m: Museum, day: string, slot: Slot, p: Party, now: Clock | null): SlotState {
  if (now && (day < now.day || (day === now.day && minutes(slot.time) + m.entry.every <= now.minute))) return "gone";
  if (partySize(p) > 0 && fits(m, p, slot)) return "open";
  if (slot.left <= 0) return slot.held > 0 ? "members" : "full";
  return partySize(p) ? "short" : "open";
}

export function partyProblem(m: Museum, p: Party): string | null {
  const size = partySize(p);
  if (!size) return "Say how many of you there are.";
  if (size > m.entry.party) return `One booking takes ${m.entry.party} people. For more, ring us and we’ll open the side gate.`;
  if (m.tickets.some((t) => t.child && p[t.id]) && !m.tickets.some((t) => !t.child && p[t.id])) return "Somebody of 16 or over has to come with them.";
  return null;
}

/* ── Money ── */

export interface Line {
  id: string;
  name: string;
  count: number;
  each: number;
  sum: number;
}
export function quote(m: Museum, p: Party, day: string): { lines: Line[]; total: number; free: boolean } {
  const free = isFree(m, day);
  const lines = m.tickets.filter((t) => p[t.id]).map((t) => ({ id: t.id, name: t.name, count: p[t.id] ?? 0, each: free ? 0 : t.price, sum: free ? 0 : t.price * (p[t.id] ?? 0) }));
  return { lines, total: lines.reduce((a, l) => a + l.sum, 0), free };
}

/* ── After the booking ── */

/** Another time until the half hour on the ticket is over. Money back until midnight before the day. */
export function canStill(m: Museum, v: Pick<Visit, "day" | "time" | "cancelled">, now: Clock): { move: boolean; refund: boolean; over: boolean } {
  const gone = now.day > v.day || (now.day === v.day && now.minute >= minutes(v.time) + m.entry.every);
  return { move: !gone && !v.cancelled, refund: now.day < v.day && !v.cancelled, over: gone };
}

/** Places on a day with somebody's own booking put back, for choosing another time. */
export function withoutMine(days: readonly DayPlaces[], m: Museum, v: Visit | null): DayPlaces[] {
  if (!v || v.cancelled) return [...days];
  return days.map((d) => (d.day !== v.day ? d : { ...d, slots: d.slots.map((s) => (s.time === v.time ? { ...s, left: Math.min(s.total, s.left + needs(m, v.party, s)) } : s)) }));
}

export function visitEvent(m: Museum, v: Visit): CalendarEvent {
  const open = openOn(m, v.day);
  const end = Math.min(minutes(v.time) + m.entry.stay, open?.to ?? 1440);
  const bring = m.tickets.filter((t) => t.bring && v.party[t.id]).map((t) => t.bring);
  return {
    id: v.reference,
    title: m.name,
    start: `${v.day}T${v.time}`,
    end: end >= 1440 ? `${addDays(v.day, 1)}T00:00` : `${v.day}T${clock(end)}`,
    timeZone: m.timeZone,
    location: m.visit.address,
    description: `Booking ${v.reference}. Come in between ${v.time} and ${clock(minutes(v.time) + m.entry.every)}.${bring.length ? ` Bring ${bring.join(" and ")}.` : ""} ${m.contact.phone}`,
    remind: 120,
  };
}
