// Calendar arithmetic for Week Rail. Days are "YYYY-MM-DD" keys counted in UTC, so no time zone can shift them.

const DAY = 86_400_000;

/** 0 is Sunday, 6 is Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/week-rail at dae24ee. */

export const dayNumber = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);
export const dayKey = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

/** How far 1 January 1970, a Thursday, sits into its week. */
const shift = (weekStartsOn: Weekday) => 4 - weekStartsOn;

/** Weeks counted from the one that holds 1 January 1970. */
export const weekOf = (key: string, weekStartsOn: Weekday) => Math.floor((dayNumber(key) + shift(weekStartsOn)) / 7);

/** The seven days of a week. */
export const daysOf = (week: number, weekStartsOn: Weekday) => Array.from({ length: 7 }, (_, i) => dayKey(week * 7 - shift(weekStartsOn) + i));

/** The reader's own date. Call it after mount only. */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** How long until the reader's next midnight, in ms. */
export function untilMidnight() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - d.getTime();
}

/** "December 2026", or both months when the week straddles two: "Nov – Dec 2026". */
export function monthLabel(days: readonly string[], locale: string) {
  const a = new Date(`${days[0]}T00:00:00Z`);
  const b = new Date(`${days[6]}T00:00:00Z`);
  const same = a.getUTCMonth() === b.getUTCMonth();
  const f = new Intl.DateTimeFormat(locale, { month: same ? "long" : "short", year: "numeric", calendar: "gregory", timeZone: "UTC" });
  // Engines disagree on the thin spaces round the dash; plain ones keep server and client alike.
  return same ? f.format(a) : f.formatRange(a, b).replace(/[\u00a0\u2009\u202f]/g, " ");
}
