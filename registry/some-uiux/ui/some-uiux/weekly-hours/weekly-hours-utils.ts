/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/weekly-hours-utils.ts @e12e427. Rewritten: a range that ends at or before its start runs past midnight (a bar open 18:00–02:00) and is checked against the next day's first hours, a range of zero length is an error, malformed entries are kept and flagged instead of silently dropped, and the readback groups days with the same hours ("Mon–Fri 09:00–17:00"). */

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];
export const WEEKDAY_NAMES: Record<Weekday, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
export const WEEKDAY_SHORT: Record<Weekday, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };

export interface TimeRange {
  start: string;
  end: string;
}
export interface WeeklyHoursRange extends TimeRange {
  day: Weekday;
}

const DAY = 24 * 60;
const isDay = (d: unknown): d is Weekday => typeof d === "string" && (WEEKDAYS as readonly string[]).includes(d);

/** "09:30" → 570. Anything else (empty, "24:00", "9:5", "07:60") is null. */
export function toMinutes(time: unknown): number | null {
  const m = typeof time === "string" ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export const fromMinutes = (minutes: number) => {
  const v = ((Math.round(minutes) % DAY) + DAY) % DAY;
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
};

/** Length in minutes: an end at or before the start runs past midnight. Null when a time is missing; 0 when they are equal. */
export function rangeLength(range: TimeRange): number | null {
  const s = toMinutes(range.start);
  const e = toMinutes(range.end);
  if (s === null || e === null) return null;
  if (s === e) return 0;
  return e > s ? e - s : e + DAY - s;
}

/** True when the range ends after midnight. */
export const overnight = (range: TimeRange) => {
  const s = toMinutes(range.start);
  const e = toMinutes(range.end);
  return s !== null && e !== null && e < s;
};

/** Ranges of one day, in the order they were entered. Entries with an unknown day are left out. */
export const dayRanges = (value: readonly WeeklyHoursRange[], day: Weekday) => (Array.isArray(value) ? value : []).filter((r) => r && r.day === day);

function replaceDay(value: readonly WeeklyHoursRange[], day: Weekday, ranges: readonly TimeRange[]): WeeklyHoursRange[] {
  return [...(Array.isArray(value) ? value : []).filter((r) => r && isDay(r.day) && r.day !== day), ...ranges.map(({ start, end }) => ({ day, start, end }))].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day));
}

export const setDayOpen = (value: readonly WeeklyHoursRange[], day: Weekday, open: boolean, fallback: TimeRange) => replaceDay(value, day, open ? [fallback] : []);

/** The next range after the latest end of the day, one hour later and one hour long; null when nothing fits before midnight. */
export function nextRange(ranges: readonly TimeRange[], fallback: TimeRange): TimeRange | null {
  if (!ranges.length) return fallback;
  if (ranges.some((r) => overnight(r) || rangeLength(r) === null)) return null;
  const latest = Math.max(...ranges.map((r) => toMinutes(r.end) ?? 0));
  const start = latest + 60;
  if (start + 60 > DAY - 1) return null;
  return { start: fromMinutes(start), end: fromMinutes(start + 60) };
}

export function addRange(value: readonly WeeklyHoursRange[], day: Weekday, fallback: TimeRange) {
  const current = dayRanges(value, day);
  const next = nextRange(current, fallback);
  return next ? replaceDay(value, day, [...current, next]) : [...value];
}
export const updateRange = (value: readonly WeeklyHoursRange[], day: Weekday, index: number, patch: Partial<TimeRange>) => replaceDay(value, day, dayRanges(value, day).map((r, i) => (i === index ? { ...r, ...patch } : r)));
export const removeRange = (value: readonly WeeklyHoursRange[], day: Weekday, index: number) => replaceDay(value, day, dayRanges(value, day).filter((_, i) => i !== index));

/** Copies one day's hours to the given days (open or closed). */
export function copyDay(value: readonly WeeklyHoursRange[], from: Weekday, to: readonly Weekday[]) {
  const source = dayRanges(value, from).map(({ start, end }) => ({ start, end }));
  return to.reduce<WeeklyHoursRange[]>((next, day) => (day === from ? next : replaceDay(next, day, source)), [...value]);
}

export type RangeProblem = "incomplete" | "empty" | "overlap" | "spill";

/**
 * Problems per day and range index: a missing time, a zero-length range, an overlap within the day, and a range that runs
 * past midnight into the next day's first hours ("spill", reported on the earlier range).
 */
export function rangeProblems(value: readonly WeeklyHoursRange[], weekdays: readonly Weekday[] = WEEKDAYS): Map<string, RangeProblem> {
  const out = new Map<string, RangeProblem>();
  const spans = (day: Weekday) =>
    dayRanges(value, day).map((r, i) => {
      const s = toMinutes(r.start);
      const len = rangeLength(r);
      return { i, s, e: s === null || len === null ? null : s + len };
    });
  weekdays.forEach((day, di) => {
    const mine = spans(day);
    for (const a of mine) {
      if (a.s === null || a.e === null) out.set(`${day}:${a.i}`, "incomplete");
      else if (a.e === a.s) out.set(`${day}:${a.i}`, "empty");
    }
    for (const a of mine)
      for (const b of mine) {
        if (a.i >= b.i || a.s === null || a.e === null || b.s === null || b.e === null || a.e === a.s || b.e === b.s) continue;
        if (a.s < b.e && b.s < a.e) {
          if (!out.has(`${day}:${a.i}`)) out.set(`${day}:${a.i}`, "overlap");
          if (!out.has(`${day}:${b.i}`)) out.set(`${day}:${b.i}`, "overlap");
        }
      }
    // The day after, cyclically (Sunday night runs into Monday) when every weekday is shown.
    const nextDay = weekdays.length === 7 ? weekdays[(di + 1) % 7] : weekdays[di + 1];
    if (!nextDay || WEEKDAYS.indexOf(nextDay) !== (WEEKDAYS.indexOf(day) + 1) % 7) return;
    const following = spans(nextDay);
    for (const a of mine) {
      if (a.s === null || a.e === null || a.e <= DAY || out.has(`${day}:${a.i}`)) continue;
      const spill = a.e - DAY;
      if (following.some((b) => b.s !== null && b.e !== null && b.e !== b.s && b.s < spill)) out.set(`${day}:${a.i}`, "spill");
    }
  });
  return out;
}

/** Open minutes in the week, counting only complete, non-empty ranges. */
export const weeklyMinutes = (value: readonly WeeklyHoursRange[], weekdays: readonly Weekday[] = WEEKDAYS) =>
  weekdays.reduce((sum, day) => sum + dayRanges(value, day).reduce((s, r) => s + (rangeLength(r) ?? 0), 0), 0);

/** "14:30" in the chosen clock: 24 → "14:30", 12 → "2:30 PM". */
export function clockLabel(time: string, cycle: 12 | 24) {
  const m = toMinutes(time);
  if (m === null) return "--:--";
  if (cycle === 24) return fromMinutes(m);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/**
 * The week in one line, days with the same hours grouped: "Mon–Fri 09:00–17:00 · Sat 10:00–14:00 · Sun closed". Ranges
 * past midnight get "(next day)". Only consecutive days in the given order are joined with a dash.
 */
export function summarize(value: readonly WeeklyHoursRange[], weekdays: readonly Weekday[] = WEEKDAYS, cycle: 12 | 24 = 24, words = { closed: "closed", nextDay: "next day" }): string {
  const text = (day: Weekday) => {
    const r = dayRanges(value, day);
    return r.length ? r.map((x) => `${clockLabel(x.start, cycle)}–${clockLabel(x.end, cycle)}${overnight(x) ? ` (${words.nextDay})` : ""}`).join(", ") : words.closed;
  };
  const groups: { days: Weekday[]; text: string }[] = [];
  for (const day of weekdays) {
    const t = text(day);
    const last = groups[groups.length - 1];
    const lastDay = last?.days[last.days.length - 1];
    if (last && last.text === t && lastDay && WEEKDAYS.indexOf(day) === WEEKDAYS.indexOf(lastDay) + 1) last.days.push(day);
    else groups.push({ days: [day], text: t });
  }
  return groups.map((g) => `${g.days.length > 2 ? `${WEEKDAY_SHORT[g.days[0]]}–${WEEKDAY_SHORT[g.days[g.days.length - 1]]}` : g.days.map((d) => WEEKDAY_SHORT[d]).join(", ")} ${g.text}`).join(" · ");
}
