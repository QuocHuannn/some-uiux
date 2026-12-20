/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/timezone-picker-utils.ts @e12e427 (renamed zones, validity cache); the wall-clock resolver is new. */

/**
 * Wall-clock time in an IANA time zone, read and written through the platform Intl API only (no tz database of our
 * own). The calendar maths (days in a month, weekdays, adding days) is pure and zone-free; only turning a wall time
 * into an instant needs the zone, and `resolveWall` reports when that wall time does not exist (the hour skipped when
 * clocks spring forward) or exists twice (the hour repeated when they fall back).
 */

/** A wall-clock time. `month` is 1-12. */
export interface Wall {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export type ResolvedWall =
  /** The wall time happens once. */
  | { kind: "exact"; at: number }
  /** The wall time happens twice (clocks fell back): `at` is the first time, `later` the repeat. */
  | { kind: "ambiguous"; at: number; later: number }
  /**
   * The wall time is skipped (clocks sprang forward). `at` is the first instant after the gap (the wall clock reads the
   * end of the gap, e.g. 03:00); `shifted` keeps the offset from before the gap, which moves the time forward by the gap
   * (02:30 becomes 03:30), as RFC 5545 asks of calendar events.
   */
  | { kind: "gap"; at: number; shifted: number; gapMinutes: number };

const MINUTE = 60_000;
const DAY = 86_400_000;

/* ── Calendar maths (no zone) ── */

export const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Days in `month` (1-12) of `year`. */
export function daysInMonth(year: number, month: number): number {
  return month === 2 ? (isLeapYear(year) ? 29 : 28) : [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]!;
}

/** Whether year-month-day is a real date (no 30 February, no 31 April). */
export function isRealDate(year: number, month: number, day: number): boolean {
  return Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** The wall time as if it were UTC, in ms. Two walls compare and subtract like instants. */
export function wallMs(w: Pick<Wall, "year" | "month" | "day"> & Partial<Wall>): number {
  const d = new Date(0);
  d.setUTCFullYear(w.year, w.month - 1, w.day);
  d.setUTCHours(w.hour ?? 0, w.minute ?? 0, w.second ?? 0, 0);
  return d.getTime();
}

/** A wall from ms produced by `wallMs` (or any UTC ms read as a wall). */
export function wallFromMs(ms: number): Wall {
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds() };
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(year: number, month: number, day: number): number {
  return new Date(wallMs({ year, month, day })).getUTCDay();
}

/** The date `n` days after year-month-day (n may be negative). */
export function addDays(date: Pick<Wall, "year" | "month" | "day">, n: number): { year: number; month: number; day: number } {
  const w = wallFromMs(wallMs(date) + n * DAY);
  return { year: w.year, month: w.month, day: w.day };
}

/** Whole days from a to b. */
export function daysBetween(a: Pick<Wall, "year" | "month" | "day">, b: Pick<Wall, "year" | "month" | "day">): number {
  return Math.round((wallMs(b) - wallMs(a)) / DAY);
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** "2026-03-08" */
export const dateKey = (w: Pick<Wall, "year" | "month" | "day">) => `${pad(w.year, 4)}-${pad(w.month)}-${pad(w.day)}`;

/** "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm[:ss]" → a wall, or null when it is not a real date and time. */
export function parseWall(text: string): Wall | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(text.trim());
  if (!m) return null;
  const w: Wall = { year: +m[1]!, month: +m[2]!, day: +m[3]!, hour: m[4] ? +m[4] : 0, minute: m[5] ? +m[5] : 0, second: m[6] ? +m[6] : 0 };
  return isRealDate(w.year, w.month, w.day) && w.hour < 24 && w.minute < 60 && w.second < 60 ? w : null;
}

/* ── Zones ── */

// Engines still list some zones under old names that nobody searches for; every engine accepts the new ones.
const RENAMED: Record<string, string> = {
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Godthab": "America/Nuuk",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};

/** The current name of a zone that was renamed (Asia/Saigon → Asia/Ho_Chi_Minh); other names come back unchanged. */
export const currentZoneName = (zone: string) => RENAMED[zone] ?? zone;

const validity = new Map<string, boolean>();

/** Whether Intl knows the zone. Unknown names make Intl throw, so check before formatting. */
export function isValidTimeZone(zone: string): boolean {
  let ok = validity.get(zone);
  if (ok === undefined) {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: zone });
      ok = zone.length > 0;
    } catch {
      ok = false;
    }
    validity.set(zone, ok);
  }
  return ok;
}

/** The device's zone, or "UTC" when Intl cannot tell. Read after mount: it differs between server and browser. */
export function deviceTimeZone(): string {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return z && isValidTimeZone(z) ? currentZoneName(z) : "UTC";
  } catch {
    return "UTC";
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function partsFormat(zone: string) {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    formatters.set(zone, f);
  }
  return f;
}

/** The wall clock in `zone` at instant `ms`. */
export function wallAt(ms: number, zone: string): Wall {
  const w: Wall = { year: 0, month: 1, day: 1, hour: 0, minute: 0, second: 0 };
  for (const p of partsFormat(zone).formatToParts(ms)) {
    if (p.type === "year") w.year = +p.value;
    else if (p.type === "month") w.month = +p.value;
    else if (p.type === "day") w.day = +p.value;
    else if (p.type === "hour") w.hour = +p.value % 24;
    else if (p.type === "minute") w.minute = +p.value;
    else if (p.type === "second") w.second = +p.value;
  }
  return w;
}

/** Minutes the zone is ahead of UTC at instant `ms` (+420 for UTC+7, -300 for UTC-5). */
export function offsetAt(ms: number, zone: string): number {
  const whole = Math.floor(ms / 1000) * 1000;
  return Math.round((wallMs(wallAt(whole, zone)) - whole) / MINUTE);
}

/**
 * The instant(s) a wall time names in `zone`. Offsets are read a day either side, so any one transition near the wall
 * time is seen; the gap's end is found by bisection to the minute.
 */
export function resolveWall(w: Wall, zone: string): ResolvedWall {
  const local = wallMs(w);
  const before = offsetAt(local - DAY, zone);
  const after = offsetAt(local + DAY, zone);
  const hits = [...new Set([before, after])]
    .map((o) => local - o * MINUTE)
    .filter((t) => t + offsetAt(t, zone) * MINUTE === local)
    .sort((a, b) => a - b);
  if (hits.length === 2) return { kind: "ambiguous", at: hits[0]!, later: hits[1]! };
  if (hits.length === 1) return { kind: "exact", at: hits[0]! };
  // Skipped: the wall time falls in the hour the clocks jumped over.
  let lo = local - after * MINUTE;
  let hi = local - before * MINUTE;
  if (lo > hi) [lo, hi] = [hi, lo];
  lo = Math.floor(lo / MINUTE);
  hi = Math.ceil(hi / MINUTE);
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (offsetAt(mid * MINUTE, zone) === before) lo = mid;
    else hi = mid;
  }
  return { kind: "gap", at: hi * MINUTE, shifted: local - before * MINUTE, gapMinutes: Math.abs(after - before) };
}

/**
 * The zone's offset over a whole wall day when it does not change during it, else null. Checked well outside the day
 * (any offset from -12h to +14h), so a null can be a transition just before or after the day: callers then take the
 * slow, exact path.
 */
export function steadyOffset(date: Pick<Wall, "year" | "month" | "day">, zone: string): number | null {
  const start = wallMs(date);
  const a = offsetAt(start - 14 * 3_600_000, zone);
  const b = offsetAt(start + DAY + 12 * 3_600_000, zone);
  return a === b ? a : null;
}

/** "UTC+07:00", "UTC−03:30", "UTC" for offset minutes. */
export function formatOffset(minutes: number): string {
  if (minutes === 0) return "UTC";
  const a = Math.abs(minutes);
  return `UTC${minutes < 0 ? "\u2212" : "+"}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

/** Every zone the platform knows, under current names, with UTC first. */
export function listTimeZoneIds(): string[] {
  let ids: string[] = [];
  try {
    // Older engines (Safari before 15.4) lack supportedValuesOf: the list is then UTC plus any zone passed in.
    ids = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  } catch {
    ids = [];
  }
  const set = new Set(ids.map(currentZoneName).filter(isValidTimeZone));
  set.delete("UTC");
  return ["UTC", ...set];
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();
/** Intl.DateTimeFormat cached by locale, zone and options. */
export function zonedFormat(zone: string, options: Intl.DateTimeFormatOptions, locale?: string): Intl.DateTimeFormat {
  const key = `${locale ?? ""}|${zone}|${JSON.stringify(options)}`;
  let f = dateFormats.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
    dateFormats.set(key, f);
  }
  return f;
}
