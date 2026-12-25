/** @registry part-of="date-picker" */
/** Pure logic of the date picker: reading a typed date and time, formatting, bounds and the quick picks. Intl only. */
import { dateText } from "@/lib/some-uiux/utils";
import { addDays, addMonths, startOfDay } from "./calendar/calendar-utils";

export interface DateQuickPick {
  id: string;
  label: string;
  date: Date;
}

/** Day, month and year order for a locale, from Intl: "dmy" (en-GB, vi), "mdy" (en-US) or "ymd" (ja, ISO-like). */
export function dateOrder(locale?: string): "dmy" | "mdy" | "ymd" {
  const parts = new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(new Date(2026, 10, 20));
  const seq = parts
    .filter((p) => p.type === "day" || p.type === "month" || p.type === "year")
    .map((p) => p.type[0])
    .join("");
  return seq === "mdy" || seq === "ymd" ? seq : "dmy";
}

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const monthIndex = (s: string) => MONTHS.indexOf(s.slice(0, 3));
const weekdayIndex = (s: string) => WEEKDAYS.indexOf(s.slice(0, 3));

/** A real calendar day? (31/02 is not.) */
function makeDay(y: number, m: number, d: number): Date | null {
  if (m < 0 || m > 11 || d < 1 || d > 31) return null;
  const out = new Date(y, m, d);
  return out.getFullYear() === y && out.getMonth() === m && out.getDate() === d ? out : null;
}
const fullYear = (y: number) => (y < 100 ? 2000 + y : y);

/** "3pm", "3:30 pm", "15:30", "9h", "noon". Returns the time and the text without it. */
export function parseTime(text: string): { time: { h: number; m: number } | null; rest: string } {
  const s = text.trim().toLowerCase();
  if (/\bnoon\b/.test(s)) return { time: { h: 12, m: 0 }, rest: s.replace(/\b(at\s+)?noon\b/, "").trim() };
  if (/\bmidnight\b/.test(s)) return { time: { h: 0, m: 0 }, rest: s.replace(/\b(at\s+)?midnight\b/, "").trim() };
  const re = /(?:\bat\s+)?(?<![\d/.-])(\d{1,2})(?:[:h.](\d{2}))?\s*(am|pm|a|p|h)?\b(?![/.-]\d)/g;
  let found: { h: number; m: number; at: number; len: number } | null = null;
  for (const mt of s.matchAll(re)) {
    const [all, hs, ms, suf] = mt;
    if (!ms && !suf) continue; // a bare number is a day, not a time
    let h = Number(hs);
    const m = ms ? Number(ms) : 0;
    if (suf === "pm" || suf === "p") h = h % 12 + 12;
    else if (suf === "am" || suf === "a") h = h % 12;
    if (h > 23 || m > 59) continue;
    found = { h, m, at: mt.index ?? 0, len: all.length };
  }
  if (!found) return { time: null, rest: s };
  return { time: { h: found.h, m: found.m }, rest: (s.slice(0, found.at) + s.slice(found.at + found.len)).replace(/\s+/g, " ").trim() };
}

/**
 * Reads what someone typed. Returns the day (and a time when one was typed), or null.
 * Two-part numeric dates ("20/11") take the next such day from today when the year is left out.
 */
export function parseDateInput(text: string, o: { today?: Date; locale?: string } = {}): { date: Date; time: { h: number; m: number } | null } | null {
  const today = startOfDay(o.today ?? new Date());
  const { time, rest } = parseTime(text);
  const s = rest
    .replace(/[,]/g, " ")
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const day = (d: Date | null) => (d ? { date: d, time } : null);
  if (!s) return time ? { date: today, time } : null;

  if (s === "today" || s === "now") return day(today);
  if (s === "tomorrow" || s === "tmr" || s === "tmrw") return day(addDays(today, 1));
  if (s === "yesterday") return day(addDays(today, -1));

  let m = s.match(/^in (\d{1,3}) (day|week|month|year)s?$/);
  if (m) {
    const n = Number(m[1]);
    return day(m[2] === "day" ? addDays(today, n) : m[2] === "week" ? addDays(today, 7 * n) : m[2] === "month" ? addMonths(today, n) : addMonths(today, 12 * n));
  }
  if (s === "next week") return day(addDays(today, 7));
  if (s === "next month") return day(addMonths(today, 1));

  // "fri" / "this fri": the coming Friday, today included. "next fri": the first Friday after today.
  m = s.match(/^(this |next )?([a-z]+)$/);
  if (m && (m[2] ?? "").length >= 3 && weekdayIndex(m[2] ?? "") >= 0) {
    const diff = (weekdayIndex(m[2] ?? "") - today.getDay() + 7) % 7;
    return day(addDays(today, m[1] === "next " && diff === 0 ? 7 : diff));
  }

  // ISO: 2026-11-20 or 2026/11/20.
  m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return day(makeDay(Number(m[1]), Number(m[2]) - 1, Number(m[3])));

  // Numeric in locale order: 20/11/2026, 11/20/26, 20.11, 20-11.
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?$/);
  if (m) {
    const order = dateOrder(o.locale);
    const a = Number(m[1]);
    const b = Number(m[2]);
    const [d, mo] = order === "mdy" ? [b, a] : [a, b];
    if (m[3]) return day(makeDay(fullYear(Number(m[3])), mo - 1, d));
    const thisYear = makeDay(today.getFullYear(), mo - 1, d);
    if (!thisYear) return null;
    return day(thisYear < today ? makeDay(today.getFullYear() + 1, mo - 1, d) : thisYear);
  }

  // Month names: "nov 20", "20 nov", "november 20 2026", "20 november 2026".
  m = s.match(/^([a-z]{3,}) (\d{1,2})(?: (\d{2,4}))?$/) ?? null;
  let mi = -1;
  let d = 0;
  let y: number | null = null;
  if (m && monthIndex(m[1] ?? "") >= 0) [mi, d, y] = [monthIndex(m[1] ?? ""), Number(m[2]), m[3] ? fullYear(Number(m[3])) : null];
  else {
    m = s.match(/^(\d{1,2}) ([a-z]{3,})(?: (\d{2,4}))?$/);
    if (m && monthIndex(m[2] ?? "") >= 0) [mi, d, y] = [monthIndex(m[2] ?? ""), Number(m[1]), m[3] ? fullYear(Number(m[3])) : null];
  }
  if (mi >= 0) {
    if (y !== null) return day(makeDay(y, mi, d));
    const thisYear = makeDay(today.getFullYear(), mi, d);
    if (!thisYear) return null;
    return day(thisYear < today ? makeDay(today.getFullYear() + 1, mi, d) : thisYear);
  }
  return null;
}

/** Puts a time on a day (or keeps the day's own when none is given). */
export const withTime = (d: Date, t: { h: number; m: number } | null | undefined) => (t ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), t.h, t.m) : d);

/** "Fri, Nov 20, 2026" or with time "Fri, Nov 20, 2026, 3:00 PM", in the locale's own order. */
export function formatDate(d: Date | null | undefined, o: { locale?: string; time?: boolean; weekday?: boolean } = {}): string {
  if (!d) return "";
  const f = new Intl.DateTimeFormat(o.locale, {
    weekday: o.weekday === false ? undefined : "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(o.time ? { hour: "numeric", minute: "2-digit" } : {}),
  });
  return dateText(f, d);
}

export interface DateSanityOptions {
  /** Which side of today the date belongs on: a booking is "future", a birth date "past". */
  expect?: "future" | "past";
  /** Further than this many years from today reads as a year typo. Default 2. */
  maxYearsAway?: number;
  /** Flag Saturdays and Sundays. */
  weekends?: boolean;
}

export interface DateSanity {
  /** Whole days from today: 0 today, 1 tomorrow, −1 yesterday. */
  days: number;
  /** What looks wrong, if anything. Checked in this order: year, side of today, weekend. */
  problem?: "year" | "past" | "future" | "weekend";
  /** The likely intended day (same day and month in a nearby year, or the next Monday), when there is one. */
  fix?: Date;
}

/* dateSanity: adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/date-sanity-input/date-sanity-input.tsx @51b9077 (year typo, wrong side of today, weekend, each with a fix). Rewritten on local calendar days; fixes only land on the expected side of today. */

/** Same month and day in `year`, or null when that day does not exist (29 February). */
function inYear(d: Date, year: number): Date | null {
  const out = new Date(year, d.getMonth(), d.getDate(), d.getHours(), d.getMinutes());
  return out.getMonth() === d.getMonth() ? out : null;
}

/**
 * Sanity checks for a picked day against `today` (local calendar days, so daylight saving does not shift the count).
 * A year typo (2062 for 2026) offers the same day in the nearest year on the expected side of today; a day on the
 * wrong side offers the same day in the next (or previous) year when that is within a year; a weekend offers the
 * Monday after.
 */
export function dateSanity(d: Date, today: Date, { expect, maxYearsAway = 2, weekends = false }: DateSanityOptions = {}): DateSanity {
  const t = startOfDay(today);
  const day = startOfDay(d);
  const days = Math.round((Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 86_400_000);
  if (Math.abs(days) > maxYearsAway * 366) {
    // The nearest year around today on the expected side that reads as a slip on the typed one, two digits still in
    // place (2062 → 2027, 2206 → 2026); none for another year altogether (1850 on a birth date is not "this March").
    const y = t.getFullYear();
    const typed = String(d.getFullYear()).padStart(4, "0");
    const fix = [y - 1, y, y + 1]
      .filter((year) => [...String(year)].filter((c, i) => c === typed[i]).length >= 2)
      .map((year) => inYear(d, year))
      .filter((c): c is Date => !!c && (expect === "future" ? startOfDay(c) >= t : expect === "past" ? startOfDay(c) <= t : true))
      .sort((a, b) => Math.abs(a.getTime() - t.getTime()) - Math.abs(b.getTime() - t.getTime()))[0];
    return { days, problem: "year", fix };
  }
  // The same day a year later (or earlier) is offered only when it lands on the expected side, within a year.
  const shift = (years: number) => {
    const c = inYear(d, d.getFullYear() + years);
    const gap = c ? (startOfDay(c).getTime() - t.getTime()) * Math.sign(years) : -1;
    return c && gap >= 0 && gap <= 366 * 86_400_000 ? c : undefined;
  };
  if (expect === "future" && days < 0) return { days, problem: "past", fix: shift(1) };
  if (expect === "past" && days > 0) return { days, problem: "future", fix: shift(-1) };
  const weekday = d.getDay();
  if (weekends && (weekday === 0 || weekday === 6)) return { days, problem: "weekend", fix: withTime(addDays(d, weekday === 6 ? 2 : 1), { h: d.getHours(), m: d.getMinutes() }) };
  return { days };
}

/** "HH:mm" for <input type="time">. */
export const timeValue = (d: Date | null | undefined) => (d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : "");

/** Why a day can't be used, or null. */
export function dateProblem(d: Date, o: { min?: Date; max?: Date; isDateDisabled?: (d: Date) => boolean; locale?: string }): string | null {
  if (o.min && startOfDay(d) < startOfDay(o.min)) return `Pick ${formatDate(o.min, { locale: o.locale, weekday: false })} or later`;
  if (o.max && startOfDay(d) > startOfDay(o.max)) return `Pick ${formatDate(o.max, { locale: o.locale, weekday: false })} or earlier`;
  if (o.isDateDisabled?.(d)) return "That day isn't available";
  return null;
}

const QUICK_PICKS: { id: string; label: string; at: (t: Date) => Date }[] = [
  { id: "today", label: "Today", at: (t) => t },
  { id: "tomorrow", label: "Tomorrow", at: (t) => addDays(t, 1) },
  { id: "next-monday", label: "Next Monday", at: (t) => addDays(t, ((1 - t.getDay() + 7) % 7) || 7) },
  { id: "week", label: "In a week", at: (t) => addDays(t, 7) },
  { id: "month", label: "In a month", at: (t) => addMonths(t, 1) },
];

/** The default quick picks without their dates, for a render that does not know today yet. */
export const defaultQuickPickLabels: { id: string; label: string }[] = QUICK_PICKS.map(({ id, label }) => ({ id, label }));

/** Today, Tomorrow, Next Monday, In a week, In a month. Pass `today` when calling while rendering. */
export function defaultQuickPicks(today = new Date()): DateQuickPick[] {
  const t = startOfDay(today);
  return QUICK_PICKS.map(({ id, label, at }) => ({ id, label, date: at(t) }));
}
