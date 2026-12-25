/** @registry part-of="opening-hours" */
/*
 * Whether a place is open, on its own clock. Takes the same week that WeeklyHours edits, plus dates that differ.
 *
 * Hours belong to the day they start on: at 00:30 on Saturday a bar is still in Friday's hours, and a holiday on the
 * 25th leaves the late end of the 24th alone. Spans that touch count as one, so a place that never closes is written
 * as `allDay()` on every day and reads "Open 24 hours".
 */
import { wallTime, zonedInstant } from "../calendar/calendar-zone";
import { WEEKDAYS, dayRanges, overnight, rangeLength, toMinutes, type TimeRange, type Weekday, type WeeklyHoursRange } from "../weekly-hours/weekly-hours-utils";

export interface HolidayHours {
  /** First day, "2026-12-24". */
  from: string;
  /** Last day, included. Default `from`. */
  to?: string;
  name: string;
  /** Hours that replace the usual ones. Left out or empty: closed. */
  hours?: readonly TimeRange[];
}

export interface OpeningSchedule {
  hours: readonly WeeklyHoursRange[];
  /** IANA zone of the place. */
  timeZone: string;
  holidays?: readonly HolidayHours[];
}

export interface OpenSpan {
  start: Date;
  end: Date;
  /** The day the hours belong to. */
  day: string;
}

export type OpeningState = "open" | "closing-soon" | "opening-soon" | "closed";

export interface OpeningStatus {
  state: OpeningState;
  isOpen: boolean;
  /** When it closes. Null while closed, and for a place that does not close within the next week. */
  closes: Date | null;
  /** When it next opens. Null while open, and when no opening is known for the coming year. */
  opens: Date | null;
  /** Whole minutes to `closes` or `opens`, rounded up. */
  minutes: number | null;
  /** The day whose hours count now: yesterday while late hours still run, otherwise today. */
  day: string;
  /** The entry in `holidays` that covers `day`. */
  holiday: HolidayHours | null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const parts = (day: string) => day.split("-").map(Number) as [number, number, number];

export function addDays(day: string, n: number): string {
  const [y, m, d] = parts(day);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
export const weekdayOf = (day: string): Weekday => WEEKDAYS[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7] ?? "mon";
/** The calendar day at `now` in the zone. */
export function dayIn(timeZone: string, now: Date): string {
  const w = wallTime(now, timeZone);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
}

/** Round the clock, in the week WeeklyHours edits: noon to midnight and midnight to noon. */
export const allDay = (day: Weekday): WeeklyHoursRange[] => [
  { day, start: "00:00", end: "12:00" },
  { day, start: "12:00", end: "00:00" },
];

export const holidayOn = (day: string, holidays: readonly HolidayHours[] = []) => holidays.find((h) => day >= h.from && day <= (h.to ?? h.from)) ?? null;

/** The hours written down for a date, earliest first. Ranges with a missing time or no length are left out. */
export function rangesOn(day: string, { hours, holidays }: Pick<OpeningSchedule, "hours" | "holidays">): TimeRange[] {
  const holiday = holidayOn(day, holidays);
  return [...(holiday ? (holiday.hours ?? []) : dayRanges(hours, weekdayOf(day)))].filter((r) => (rangeLength(r) ?? 0) > 0).sort((a, b) => (toMinutes(a.start) ?? 0) - (toMinutes(b.start) ?? 0));
}

/** The same hours as instants. A time the clocks skip moves to the first one that exists. */
export function spansOn(day: string, schedule: OpeningSchedule): OpenSpan[] {
  const [y, m, d] = parts(day);
  return rangesOn(day, schedule).flatMap((r) => {
    const at = (minutes: number) => zonedInstant(schedule.timeZone, y, m, d, 0, minutes);
    const start = at(toMinutes(r.start) ?? 0);
    const end = at((toMinutes(r.end) ?? 0) + (overnight(r) ? 1440 : 0));
    return end > start ? [{ start, end, day }] : [];
  });
}

/** True when a day's hours leave no gap from midnight to midnight. */
export function isAllDay(ranges: readonly TimeRange[]): boolean {
  let to = 0;
  for (const r of ranges) {
    const start = toMinutes(r.start) ?? 0;
    if (start > to) return false;
    to = Math.max(to, start + (rangeLength(r) ?? 0));
  }
  return ranges.length > 0 && to >= 1440;
}

const YEAR = 370;
const WEEK = 7 * 86400000;

/** Whether the place is open at `now`, until when, and when it opens next. `soon` is in minutes. */
export function openingStatus(now: Date, schedule: OpeningSchedule, soon = 60): OpeningStatus {
  const today = dayIn(schedule.timeZone, now);
  // The span `now` is in, or the next one, grown over every span that touches it.
  let span = null as OpenSpan | null;
  scan: for (let i = -1; i <= YEAR; i++) {
    // A place with nothing left in its book after this span: nine days are enough to know.
    if (span && i > 9) break;
    for (const s of spansOn(addDays(today, i), schedule)) {
      if (s.end <= now) continue;
      if (!span) span = s;
      else if (s.start <= span.end) span = { start: span.start, day: span.day, end: s.end > span.end ? s.end : span.end };
      else break scan;
      if (span.start > now || span.end.getTime() - now.getTime() > WEEK) break scan;
    }
  }
  const isOpen = !!span && span.start <= now;
  const forGood = isOpen && !!span && span.end.getTime() - now.getTime() > WEEK;
  const closes = isOpen && span && !forGood ? span.end : null;
  const opens = !isOpen && span ? span.start : null;
  const edge = closes ?? opens;
  const minutes = edge ? Math.ceil((edge.getTime() - now.getTime()) / 60000) : null;
  const near = minutes !== null && minutes <= soon;
  // A span that began yesterday only keeps yesterday's row while it is late hours, not when the place never closes.
  const late = isOpen && !!span && span.day < today && !spansOn(today, schedule).some((s) => s.start <= now && now < s.end);
  const day = late ? addDays(today, -1) : today;
  return { state: isOpen ? (near && closes ? "closing-soon" : "open") : near ? "opening-soon" : "closed", isOpen, closes, opens, minutes, day, holiday: holidayOn(day, schedule.holidays) };
}

/* ── Words ── */

/** Browsers and servers disagree about the narrow space before AM and PM. */
const plain = (s: string) => s.replace(/[\u202f\u00a0\u2009]/g, " ");

export const timeText = (at: Date, timeZone: string, locale: string, hourCycle: 12 | 24) =>
  plain(new Intl.DateTimeFormat(locale, { timeZone, hour: hourCycle === 24 ? "2-digit" : "numeric", minute: "2-digit", hourCycle: hourCycle === 24 ? "h23" : "h12" }).format(at));

/** "18:00 – 02:00" as the place writes it. Midnight at the end stays 00:00, or 12:00 AM. */
export function rangeText(range: TimeRange, locale: string, hourCycle: 12 | 24): string {
  const at = (time: string) => timeText(new Date(`2026-01-01T${time}:00Z`), "UTC", locale, hourCycle);
  return `${at(range.start)} – ${at(range.end)}`;
}

export const dayText = (day: string, locale: string, options: Intl.DateTimeFormatOptions) => plain(new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`)));

/** Every visible and spoken string of the status line. `{time}`, `{day}`, `{minutes}`, `{name}` are filled in. */
export const OPENING_WORDS = {
  open: "Open",
  closingSoon: "Closing soon",
  openingSoon: "Opening soon",
  closed: "Closed",
  always: "Open 24 hours",
  closesAt: "closes at {time}",
  closesIn: "closes at {time}, in {minutes}\u00a0min",
  /** A run of days without a break that ends on a later day. */
  closesOn: "closes {day} at {time}",
  opensAt: "opens at {time}",
  opensIn: "opens at {time}, in {minutes}\u00a0min",
  opensTomorrow: "opens tomorrow at {time}",
  opensOn: "opens {day} at {time}",
  /** Closed with nothing in sight. */
  unknown: "no opening date yet",
  closedFor: "Closed for {name}",
};
export type OpeningWords = typeof OPENING_WORDS;

export const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

/** The status in two parts: "Closing soon" and "closes at 18:00, in 25 min". */
export function statusText(status: OpeningStatus, now: Date, { timeZone, locale = "en-US", hourCycle = 24, words = OPENING_WORDS }: { timeZone: string; locale?: string; hourCycle?: 12 | 24; words?: OpeningWords }): { label: string; detail: string } {
  const time = (at: Date) => timeText(at, timeZone, locale, hourCycle);
  const today = dayIn(timeZone, now);
  const { closes, opens, minutes } = status;
  if (status.isOpen) {
    if (!closes) return { label: words.always, detail: "" };
    if (status.state === "closing-soon") return { label: words.closingSoon, detail: fill(words.closesIn, { time: time(closes), minutes: minutes ?? 0 }) };
    // Late hours end "at 02:00"; only an end more than a day off needs its day.
    const far = closes.getTime() - now.getTime() > 86400000;
    return { label: words.open, detail: far ? fill(words.closesOn, { time: time(closes), day: dayText(dayIn(timeZone, closes), locale, { weekday: "long" }) }) : fill(words.closesAt, { time: time(closes) }) };
  }
  if (status.state === "opening-soon" && opens) return { label: words.openingSoon, detail: fill(words.opensIn, { time: time(opens), minutes: minutes ?? 0 }) };
  // "Closed for Christmas Day" only when the holiday is why: not after its short hours have ended.
  const label = status.holiday && !status.holiday.hours?.length ? fill(words.closedFor, { name: status.holiday.name }) : words.closed;
  if (!opens) return { label, detail: words.unknown };
  const on = dayIn(timeZone, opens);
  const away = daysBetween(today, on);
  if (away === 0) return { label, detail: fill(words.opensAt, { time: time(opens) }) };
  if (away === 1) return { label, detail: fill(words.opensTomorrow, { time: time(opens) }) };
  return { label, detail: fill(words.opensOn, { time: time(opens), day: dayText(on, locale, away < 7 ? { weekday: "long" } : { day: "numeric", month: "long" }) }) };
}
