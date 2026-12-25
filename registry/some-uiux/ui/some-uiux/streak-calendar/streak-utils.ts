/** Pure date work for the streak calendar, on "YYYY-MM-DD" keys in UTC so daylight saving never skips or repeats a day. */

const DAY = 86_400_000;

/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/streak-calendar.tsx @bf4d489 (date helpers, rewritten on UTC day keys). */

/** The day key of a timestamp in the reader's own time zone. */
export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Milliseconds at UTC midnight of a day key. */
export function keyToTime(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y!, (m ?? 1) - 1, d ?? 1);
}

export function timeToKey(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

export const addDays = (key: string, n: number) => timeToKey(keyToTime(key) + n * DAY);

/** 0 = Sunday … 6 = Saturday. */
export const weekday = (key: string) => new Date(keyToTime(key)).getUTCDay();

/** The first day of the week holding `key`. */
export function weekStart(key: string, startsOn: 0 | 1): string {
  return addDays(key, -((weekday(key) - startsOn + 7) % 7));
}

/** "2026-12" → every day key of December 2026. */
export function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export interface StreakStats {
  /** Active days in the run that reaches today, or yesterday while today is still open. */
  current: number;
  /** The most active days in any run. */
  longest: number;
  /** Today already has activity. */
  doneToday: boolean;
}

/**
 * Streak numbers. A rest day keeps a run going without adding to it. Today never breaks a run: until today has
 * activity, the run that ended yesterday still counts as current.
 */
export function streakStats(active: Iterable<string>, rest: Iterable<string>, today: string): StreakStats {
  const on = new Set(active);
  const kept = new Set(rest);
  const doneToday = on.has(today);
  let current = 0;
  for (let day = doneToday || kept.has(today) ? today : addDays(today, -1); on.has(day) || kept.has(day); day = addDays(day, -1)) {
    if (on.has(day)) current += 1;
  }
  let longest = 0;
  let run = 0;
  let prev = "";
  for (const day of [...new Set([...on, ...kept])].filter((d) => d <= today).sort()) {
    run = prev && addDays(prev, 1) === day ? run : 0;
    if (on.has(day)) run += 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  return { current, longest, doneToday };
}
