/** @registry part-of="stay-calendar" */
/* The rules of the calendar, without React. Days are "YYYY-MM-DD". A stay runs from the day of arrival to the day of leaving; its last night is the one before. */

import { dateText } from "@/lib/some-uiux/utils";

export interface StayRoom {
  id: string;
  name: string;
  note?: string;
  /** A night, in minor units. */
  rate: number;
  /** A night from Friday or Saturday. Default `rate`. */
  weekendRate?: number;
  /** The fewest nights. Default 1. A gap between two stays that is shorter can still be filled whole. */
  min?: number;
}
export interface Stay {
  room: string;
  from: string;
  /** The day of leaving. */
  to: string;
}
export interface StayBook {
  taken: readonly Stay[];
  /** The first night that can be booked. */
  today: string;
  /** The last night that can be booked. */
  last: string;
}

const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86400000);
export const isWeekend = (day: string) => [5, 6].includes(new Date(utc(day)).getUTCDay());
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), utc(day));
/** The day it is now in a time zone, or on this device. */
export function dayIn(timeZone: string | undefined, now: Date): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export const isFree = (b: StayBook, room: string, day: string) => day >= b.today && day <= b.last && !b.taken.some((t) => t.room === room && day >= t.from && day < t.to);
export const rateOn = (room: StayRoom, day: string) => (isWeekend(day) ? (room.weekendRate ?? room.rate) : room.rate);

/** The free nights in a row around this one: the first of them, and the day after the last. */
function gapAround(b: StayBook, room: string, day: string): { from: string; to: string } {
  let from = day;
  let to = addDays(day, 1);
  while (isFree(b, room, addDays(from, -1))) from = addDays(from, -1);
  while (isFree(b, room, to)) to = addDays(to, 1);
  return { from, to };
}

export type StayTrouble = "taken" | "short";
/** What stands in the way of a stay, or null. */
export function troubleWith(b: StayBook, room: StayRoom, from: string, to: string): StayTrouble | null {
  const nights = nightsBetween(from, to);
  if (nights < 1) return "short";
  for (let i = 0; i < nights; i++) if (!isFree(b, room.id, addDays(from, i))) return "taken";
  const fillsGap = !isFree(b, room.id, addDays(from, -1)) && !isFree(b, room.id, to);
  return nights < (room.min ?? 1) && !fillsGap ? "short" : null;
}

/** The shortest stay a free night can start: moved earlier when the next one is in the way, or the whole gap when it is short. */
export function startAt(b: StayBook, room: StayRoom, day: string): Stay {
  const min = room.min ?? 1;
  const gap = gapAround(b, room.id, day);
  if (nightsBetween(gap.from, gap.to) <= min) return { room: room.id, ...gap };
  const to = [addDays(day, min), gap.to].sort()[0]!;
  return { room: room.id, from: addDays(to, -min), to };
}

/**
 * What a press on a free night does. In the room that is chosen it moves the nearer end of the stay: a later night becomes
 * the last one, an earlier night the first. With something in between, or in another room, it begins a new stay.
 */
export function pressNight(b: StayBook, room: StayRoom, day: string, now: Stay | null): { stay: Stay; short: boolean } {
  if (now?.room === room.id) {
    const next = day < now.from ? { ...now, from: day } : { ...now, to: addDays(day, 1) };
    const trouble = troubleWith(b, room, next.from, next.to);
    if (!trouble) return { stay: next, short: false };
    if (trouble === "short") return { stay: now, short: true };
  }
  return { stay: startAt(b, room, day), short: false };
}

export interface StayQuote {
  nights: number;
  lines: { rate: number; nights: number; sum: number }[];
  total: number;
}
export function quoteStay(room: StayRoom, from: string, to: string): StayQuote {
  const nights = Math.max(0, nightsBetween(from, to));
  const by = new Map<number, number>();
  for (let i = 0; i < nights; i++) {
    const rate = rateOn(room, addDays(from, i));
    by.set(rate, (by.get(rate) ?? 0) + 1);
  }
  const lines = [...by].map(([rate, n]) => ({ rate, nights: n, sum: rate * n }));
  return { nights, lines, total: lines.reduce((a, l) => a + l.sum, 0) };
}

/** An amount in minor units as text, without ".00" on whole amounts. */
export function rateText(locale: string, currency: string): (minor: number) => string {
  const some = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = some.resolvedOptions().maximumFractionDigits ?? 2;
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return (minor) => (minor % 10 ** digits ? some : whole).format(minor / 10 ** digits);
}
