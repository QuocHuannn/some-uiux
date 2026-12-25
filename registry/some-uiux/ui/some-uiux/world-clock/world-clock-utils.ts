/* Cities against one stretch of time: what each clock says, who is at work, when it is light. Zones are read through Intl only. No React. */

import { addDays, daysBetween, offsetAt, resolveWall, wallAt, type Wall } from "../timezone-picker/zoned-time";

export interface WorldCity {
  /** IANA zone, such as "Asia/Ho_Chi_Minh". */
  timeZone: string;
  /** Default: the city in the zone's name. */
  name?: string;
  /** A second word, such as the country, a person or an office. */
  note?: string;
  /** With both, day and night follow the real sun. Without them it is day from 06:00 to 18:00. */
  lat?: number;
  lng?: number;
  /** Working hours on the clock there, such as ["08:30", "17:00"]. An end before the start runs past midnight. */
  work?: readonly [string, string];
  /** 0 is Sunday. */
  workDays?: readonly number[];
}

export interface Span {
  start: number;
  end: number;
}

const HOUR = 3_600_000;
const MINUTE = 60_000;

export const cityKey = (c: WorldCity) => `${c.timeZone}|${c.name ?? ""}`;

/** Without the time: 23:00 today and 00:00 the day after tomorrow are two dates apart, not one day and an hour. */
const dateOf = (w: Wall) => ({ year: w.year, month: w.month, day: w.day });
const instant = (w: Wall, zone: string) => resolveWall(w, zone).at;
const midnight = (d: Pick<Wall, "year" | "month" | "day">, zone: string) => instant({ ...d, hour: 0, minute: 0, second: 0 }, zone);

/** The whole day around `at` on the clock of `zone`: 24 hours, or 23 or 25 when the clocks change. */
export function dayAround(at: number, zone: string): Span {
  const w = wallAt(at, zone);
  return { start: midnight(w, zone), end: midnight(addDays(w, 1), zone) };
}

/** The same time on the clock, `n` days on. */
export const sameTime = (at: number, zone: string, n: number): number => {
  const w = wallAt(at, zone);
  return instant({ ...w, ...addDays(w, n) }, zone);
};

export interface CityTime {
  wall: Wall;
  /** Minutes ahead of home; negative is behind. */
  ahead: number;
  /** Days from the date at home: 1 is tomorrow. */
  day: number;
}

export function cityTime(at: number, zone: string, home: string): CityTime {
  const wall = wallAt(at, zone);
  return { wall, ahead: offsetAt(at, zone) - offsetAt(at, home), day: daysBetween(dateOf(wallAt(at, home)), dateOf(wall)) };
}

/** "5 h ahead", "9 h 30 min behind", "same time" */
export function aheadText(minutes: number, words = { ahead: "ahead", behind: "behind", same: "same time", hours: "{n} h", minutes: "{n} min" }): string {
  if (!minutes) return words.same;
  const a = Math.abs(minutes);
  const h = Math.floor(a / 60);
  const m = a % 60;
  return `${[h && words.hours.replace("{n}", String(h)), m && words.minutes.replace("{n}", String(m))].filter(Boolean).join(" ")} ${minutes > 0 ? words.ahead : words.behind}`;
}

const clockMinutes = (t: string) => {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return h * 60 + m;
};

/** When people in a city are at work inside `window`, exact to the minute and across clock changes. */
export function workSpans(city: WorldCity, window: Span, hours: readonly [string, string], days: readonly number[]): Span[] {
  const [from, to] = (city.work ?? hours).map(clockMinutes) as [number, number];
  const open = city.workDays ?? days;
  const out: Span[] = [];
  if (from === to) return out;
  const last = dateOf(wallAt(window.end, city.timeZone));
  // From the day before: a night shift that began yesterday may still be going.
  for (let d = addDays(wallAt(window.start, city.timeZone), -1); daysBetween(d, last) >= 0; d = addDays(d, 1)) {
    if (!open.includes(new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay())) continue;
    const endDay = to < from ? addDays(d, 1) : d;
    const start = Math.max(window.start, instant({ ...d, hour: Math.floor(from / 60), minute: from % 60, second: 0 }, city.timeZone));
    // "24:00" is the next midnight.
    const end = Math.min(window.end, to === 1440 ? midnight(addDays(d, 1), city.timeZone) : instant({ ...endDay, hour: Math.floor(to / 60), minute: to % 60, second: 0 }, city.timeZone));
    if (end <= start) continue;
    // Shifts that touch, such as all day every day, are one.
    const before = out[out.length - 1];
    if (before && before.end >= start) before.end = Math.max(before.end, end);
    else out.push({ start, end });
  }
  return out;
}

/** The parts that are in every list. */
export function sharedSpans(lists: readonly (readonly Span[])[]): Span[] {
  const [first = [], ...rest] = lists;
  return rest.reduce<Span[]>((acc, list) => acc.flatMap((a) => list.flatMap((b) => (Math.min(a.end, b.end) > Math.max(a.start, b.start) ? [{ start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) }] : []))), [...first]);
}

const RAD = Math.PI / 180;

/** Degrees the sun stands above the horizon. Good to about half a degree, which is two minutes of a sunrise. */
export function sunHeight(at: number, lat: number, lng: number): number {
  const d = (at - Date.UTC(2000, 0, 1, 12)) / 86_400_000;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const lon = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.00000036 * d) * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon));
  const down = Math.asin(Math.sin(tilt) * Math.sin(lon));
  const sidereal = (280.46061837 + 360.98564736629 * d + lng) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(down) + Math.cos(lat * RAD) * Math.cos(down) * Math.cos(sidereal - right)) / RAD;
}

/** Sunrise and sunset are when the upper edge of the sun touches the horizon, seen through the air. */
const HORIZON = -0.833;

export function isDay(city: WorldCity, at: number): boolean {
  if (city.lat !== undefined && city.lng !== undefined) return sunHeight(at, city.lat, city.lng) > HORIZON;
  const { hour } = wallAt(at, city.timeZone);
  return hour >= 6 && hour < 18;
}

/** The light parts of `window`. */
export function daySpans(city: WorldCity, window: Span): Span[] {
  const { lat, lng } = city;
  if (lat === undefined || lng === undefined) return workSpans({ timeZone: city.timeZone, work: ["06:00", "18:00"] }, window, ["06:00", "18:00"], [0, 1, 2, 3, 4, 5, 6]);
  const out: Span[] = [];
  const up = (t: number) => sunHeight(t, lat, lng) > HORIZON;
  const step = 10 * MINUTE;
  let begun: number | null = up(window.start) ? window.start : null;
  for (let t = window.start; t < window.end; t += step) {
    const next = Math.min(window.end, t + step);
    if (up(t) === up(next)) continue;
    // To the minute between the two.
    let [lo, hi] = [t, next];
    while (hi - lo > MINUTE) {
      const mid = (lo + hi) / 2;
      if (up(mid) === up(lo)) lo = mid;
      else hi = mid;
    }
    if (begun === null) begun = hi;
    else {
      out.push({ start: begun, end: hi });
      begun = null;
    }
  }
  if (begun !== null) out.push({ start: begun, end: window.end });
  return out;
}

/** Midnights in a city inside `window`, where its date changes. */
export function midnights(zone: string, window: Span): number[] {
  const out: number[] = [];
  for (let d = wallAt(window.start, zone), i = 0; i < 4; i++, d = { ...d, ...addDays(d, 1) }) {
    const t = midnight(d, zone);
    if (t > window.start && t < window.end) out.push(t);
  }
  return out;
}

/** Minutes the clocks jump during `window`, 0 when they do not. */
export const clockChange = (zone: string, window: Span) => offsetAt(window.end, zone) - offsetAt(window.start, zone);

export const HOUR_MS = HOUR;
export const MINUTE_MS = MINUTE;
