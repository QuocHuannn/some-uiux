/** @registry part-of="template-restaurant" */
/* The restaurant page's maths, without React: the fire curve, which dishes a start time gets, and whether the door is open now. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import { WEEKDAYS, dayRanges, overnight, type Weekday, type WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";
import type { Allergen, Closure, Dish, Fire, Seating } from "./restaurant-data";

/** "19:30" → 1170. Past midnight a service keeps counting: "24:30" → 1470. */
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;

/** How a time is written: "24:30" reads 00:30. */
export const shown = (time: string) => clock(minutes(time));

/* ── Days: ISO strings on the restaurant's calendar ── */

const pad = (n: number) => String(n).padStart(2, "0");
export const isoOf = (y: number, mo: number, d: number) => `${y}-${pad(mo)}-${pad(d)}`;
export function addDaysIso(iso: string, n: number): string {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
/** The day as the local-midnight Date the Calendar works in. */
export function localDay(iso: string): Date {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
/** Monday to Sunday in the restaurant's language. */
export const weekdayName = (day: Weekday, locale: string) => dayLabel(addDaysIso("2024-01-01", WEEKDAYS.indexOf(day)), locale, { weekday: "long" });
export const weekdayOf = (iso: string): Weekday => WEEKDAYS[(new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7] ?? "mon";
export function dayLabel(iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  return dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(`${iso}T12:00:00Z`));
}
/** The restaurant's calendar day at `t`. */
export function todayIn(timeZone: string, t: Date): string {
  const w = wallTime(t, timeZone);
  return isoOf(w.year, w.month, w.day);
}
/** The instant a clock in the restaurant reads `time` on `iso`. "24:30" style overflow is allowed. */
export function instantOf(iso: string, time: number, timeZone: string): Date {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return zonedInstant(timeZone, y, m, d, Math.floor(time / 60), time % 60);
}

/* ── Opening hours ── */

export const closureOn = (iso: string, closures: readonly Closure[] = []) => closures.find((c) => iso >= c.from && iso <= c.to);
export const opensOn = (iso: string, hours: readonly WeeklyHoursRange[], closures?: readonly Closure[]) => !closureOn(iso, closures) && dayRanges(hours, weekdayOf(iso)).length > 0;

export type OpenStatus = { open: true; until: Date } | { open: false; next: Date | null };

/**
 * Whether the door is open at `now`, on the restaurant's clock. A range that runs past midnight belongs to the day it
 * started on, so 00:15 on Saturday is still Friday's service; a closed day closes the service that starts on it.
 */
export function openStatus(now: Date, timeZone: string, hours: readonly WeeklyHoursRange[], closures?: readonly Closure[]): OpenStatus {
  const today = todayIn(timeZone, now);
  let next: Date | null = null;
  for (let i = -1; i <= 21; i++) {
    const iso = addDaysIso(today, i);
    if (!opensOn(iso, hours, closures)) continue;
    for (const r of dayRanges(hours, weekdayOf(iso))) {
      const start = instantOf(iso, minutes(r.start), timeZone);
      const end = instantOf(iso, minutes(r.end) + (overnight(r) ? 1440 : 0), timeZone);
      if (start <= now && now < end) return { open: true, until: end };
      if (start > now && (!next || start < next)) next = start;
    }
    if (next) return { open: false, next };
  }
  return { open: false, next };
}

/** A start time that has gone by on the restaurant's clock. */
export const passedAt = (iso: string, time: string, timeZone: string, now: Date) => instantOf(iso, minutes(time), timeZone) <= now;

/**
 * The first day with a start time still ahead, or null when the book has none. It looks at yesterday first: a service
 * with a "24:30" start is still taking tables just after midnight.
 */
export function firstServiceDay(now: Date, timeZone: string, seatings: readonly string[], hours: readonly WeeklyHoursRange[], closures: readonly Closure[] | undefined, daysAhead: number): string | null {
  const today = todayIn(timeZone, now);
  const last = seatings.at(-1);
  if (!last) return null;
  for (let i = -1; i <= daysAhead; i++) {
    const iso = addDaysIso(today, i);
    if (opensOn(iso, hours, closures) && !passedAt(iso, last, timeZone, now)) return iso;
  }
  return null;
}

/* ── The fire ── */

export interface FireCurve {
  from: number;
  to: number;
  peak: number;
  /** Degrees at a minute of the day. */
  at: (minute: number) => number;
}

/** A smooth curve through the readings that never overshoots them (monotone cubic). */
export function fireCurve(fire: Fire): FireCurve {
  const x = fire.readings.map(([t]) => minutes(t));
  const y = fire.readings.map(([, d]) => d);
  const n = x.length;
  const slope = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (y[i + 1]! - y[i]!) / (x[i + 1]! - x[i]!));
  const m = x.map((_, i) => {
    const a = slope[i - 1];
    const b = slope[i];
    if (a === undefined) return b ?? 0;
    if (b === undefined) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const at = (v: number) => {
    if (v <= x[0]!) return y[0]!;
    if (v >= x[n - 1]!) return y[n - 1]!;
    let i = 0;
    while (v > x[i + 1]!) i++;
    const h = x[i + 1]! - x[i]!;
    const t = (v - x[i]!) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (-2 * t3 + 3 * t2) * y[i + 1]! + (t3 - t2) * h * m[i + 1]!;
  };
  return { from: x[0]!, to: x[n - 1]!, peak: Math.max(...y), at };
}

export const stageAt = (fire: Fire, minute: number) => fire.stages.find((s) => minute >= minutes(s.from) && minute < minutes(s.until)) ?? (minute < minutes(fire.stages[0]?.from ?? "00:00") ? fire.stages[0] : fire.stages.at(-1));

/** The temperature as the page says it, to the nearest ten: nobody reads a fire closer than that. */
export const degreesAt = (curve: FireCurve, minute: number) => Math.round(curve.at(minute) / 10) * 10;

/* ── The menu for a start time ── */

export type DishState = "on" | "gone" | "later" | "sold-out";

/** Can a table that sits down at `time` order this, within `orderWindow` minutes? */
export function dishState(dish: Dish, time: string, orderWindow: number): DishState {
  if (dish.soldOut) return "sold-out";
  const t = minutes(time);
  if (dish.until && minutes(dish.until) <= t) return "gone";
  if (dish.from && minutes(dish.from) > t + orderWindow) return "later";
  return "on";
}

/** The start time nearest to `time` that gets the dish and still has a table. */
export function seatingFor(dish: Dish, time: string, seatings: readonly Seating[], orderWindow: number): string | null {
  const t = minutes(time);
  const ok = seatings.filter((s) => s.left > 0 && dishState(dish, s.time, orderWindow) === "on");
  return ok.sort((a, b) => Math.abs(minutes(a.time) - t) - Math.abs(minutes(b.time) - t))[0]?.time ?? null;
}

export const nearestFree = (time: string, seatings: readonly Seating[]) =>
  seatings.filter((s) => s.left > 0).sort((a, b) => Math.abs(minutes(a.time) - minutes(time)) - Math.abs(minutes(b.time) - minutes(time)))[0]?.time ?? null;

/** Diet and allergen filter: a vegan dish is also vegetarian. */
export function matches(dish: Dish, diet: "any" | "vegetarian" | "vegan", without: readonly Allergen[]): boolean {
  if (diet === "vegan" && dish.diet !== "vegan") return false;
  if (diet === "vegetarian" && !dish.diet) return false;
  return !without.some((a) => dish.contains?.includes(a));
}
