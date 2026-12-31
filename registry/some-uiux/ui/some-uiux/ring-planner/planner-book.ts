/* What is written on the pages, and every change of it as a new book. No React, no DOM. */

import { shiftDay, weekdayOf } from "../tear-off-calendar/tear-off-calendar-utils";

export interface PlannerEntry {
  id: string;
  text: string;
  /** "09:30": on that line of the plan. Without a time it is on the list. */
  time?: string;
  done?: boolean;
}
/** The entries of every day, by date: { "2027-01-05": [...] }. */
export type PlannerBook = Readonly<Record<string, readonly PlannerEntry[]>>;

export interface PlannerChange {
  type: "add" | "edit" | "tick" | "move" | "remove";
  /** The day it was on, and the day it is on now. */
  date: string;
  to: string;
  entry: PlannerEntry;
}

export const minutesOf = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};
export const timeOf = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const NOTHING: readonly PlannerEntry[] = [];
export const entriesOn = (book: PlannerBook, date: string) => book[date] ?? NOTHING;
export const onList = (entries: readonly PlannerEntry[]) => entries.filter((e) => !e.time);
/** The entry with this id, and its day. */
export const findEntry = (book: PlannerBook, date: string, id: string) => entriesOn(book, date).find((e) => e.id === id);

/** The lines of a day, `step` minutes apart. An entry outside the hours makes the day longer: nothing written is ever hidden. */
export function linesOf(entries: readonly PlannerEntry[], start: string, end: string, step: number): string[] {
  const times = entries.flatMap((e) => (e.time ? [minutesOf(e.time)] : []));
  const from = Math.floor(Math.min(minutesOf(start), ...times) / step) * step;
  const to = Math.max(minutesOf(end), ...times.map((t) => (Math.floor(t / step) + 1) * step));
  return Array.from({ length: Math.max(1, Math.ceil((to - from) / step)) }, (_, i) => timeOf(from + i * step));
}
/** What is on the line that begins at `line`, in order of time. */
export const onLine = (entries: readonly PlannerEntry[], line: string, step: number) => {
  const from = minutesOf(line);
  return entries.filter((e) => e.time && minutesOf(e.time) >= from && minutesOf(e.time) < from + step).sort((a, b) => minutesOf(a.time!) - minutesOf(b.time!));
};

const withDay = (book: PlannerBook, date: string, entries: readonly PlannerEntry[]): PlannerBook => ({ ...book, [date]: entries });

/** An id no entry of the book has. */
export function freshId(book: PlannerBook): string {
  const used = new Set(Object.values(book).flatMap((day) => day.map((e) => e.id)));
  let n = used.size + 1;
  while (used.has(`entry-${n}`)) n++;
  return `entry-${n}`;
}
export const addEntry = (book: PlannerBook, date: string, entry: PlannerEntry) => withDay(book, date, [...entriesOn(book, date), entry]);
export const changeEntry = (book: PlannerBook, date: string, id: string, patch: Partial<PlannerEntry>) =>
  withDay(
    book,
    date,
    entriesOn(book, date).map((e) => (e.id === id ? { ...e, ...patch } : e)),
  );
export const removeEntry = (book: PlannerBook, date: string, id: string) =>
  withDay(
    book,
    date,
    entriesOn(book, date).filter((e) => e.id !== id),
  );

export interface Place {
  date: string;
  /** A time, or null for the list. */
  time: string | null;
  /** On the list: before this entry. Null is the end. */
  before?: string | null;
}
export function moveEntry(book: PlannerBook, date: string, id: string, to: Place): PlannerBook {
  const entry = findEntry(book, date, id);
  if (!entry || to.before === id) return book;
  const moved: PlannerEntry = { ...entry };
  if (to.time) moved.time = to.time;
  else delete moved.time;
  const without = removeEntry(book, date, id);
  const day = entriesOn(without, to.date);
  const at = to.before ? day.findIndex((e) => e.id === to.before) : -1;
  return withDay(without, to.date, at < 0 ? [...day, moved] : [...day.slice(0, at), moved, ...day.slice(at)]);
}

/** The seven days of the week a date is in. 0 is Sunday. */
export function weekOf(date: string, weekStart: number): string[] {
  const back = (weekdayOf(date) - weekStart + 7) % 7;
  return Array.from({ length: 7 }, (_, i) => shiftDay(date, i - back));
}
