/** @registry part-of="daylight-range" */
import { wallTime, zoneOffset, zonedInstant } from "../calendar/calendar-zone";

/** Two clock times, "HH:mm" on 24 hours. An end at or before the start is on the next day. */
export interface DaylightTimes {
  start: string;
  end: string;
}

export const DAY = 1440;
const pad = (n: number) => String(n).padStart(2, "0");
export const minutesOf = (clock: string) => {
  const [h = 0, m = 0] = clock.split(":").map(Number);
  return h * 60 + m;
};
export const clockOf = (minute: number) => {
  const m = ((minute % DAY) + DAY) % DAY;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const shownClock = (minute: number, hourCycle: 12 | 24) => {
  const clock = clockOf(minute);
  if (hourCycle === 24) return clock;
  const h = Number(clock.slice(0, 2));
  return `${h % 12 || 12}:${clock.slice(3)} ${h < 12 ? "AM" : "PM"}`;
};

/** Minutes after the first midnight, with the end always later than the start. */
export function spanOf({ start, end }: DaylightTimes): [number, number] {
  const [a, b] = [minutesOf(start), minutesOf(end)];
  return [a, b <= a ? b + DAY : b];
}

/** Where 24 hours have to start to hold a span: at midnight, at noon for a night, or at the start's own hour. */
export function axisFor([a, b]: readonly [number, number]): number {
  if (b <= DAY) return 0;
  if (a >= DAY / 2 && b <= DAY * 1.5) return DAY / 2;
  const hour = Math.floor(a / 60) * 60;
  return hour + DAY >= b ? hour : a;
}

/**
 * The instant of a minute counted from midnight of `date` on the clock of `timeZone`; past 1440 is the next day.
 * A minute the clock jumps over is the moment of the jump, so a later minute is never an earlier instant.
 */
export function instantOf(date: string, minute: number, timeZone: string): Date {
  const [y = 2000, m = 1, d = 1] = date.split("-").map(Number);
  const at = zonedInstant(timeZone, y, m, d + Math.floor(minute / DAY), Math.floor((minute % DAY) / 60), minute % 60);
  const read = wallTime(at, timeZone);
  if (read.hour * 60 + read.minute === minute % DAY) return at;
  // Skipped: the jump is in the hours before, where the offset changes.
  const after = zoneOffset(at, timeZone);
  let [lo, hi] = [at.getTime() - 3 * 3600000, at.getTime()];
  while (hi - lo > 60000) {
    const mid = lo + Math.floor((hi - lo) / 120000) * 60000;
    if (zoneOffset(mid, timeZone) === after) hi = mid;
    else lo = mid;
  }
  return new Date(hi);
}

/** What the clock in `timeZone` reads at an instant. */
export function clockAt(at: Date, timeZone: string): string {
  // To the nearest minute, as almanacs print it.
  const w = wallTime(at.getTime() + 30000, timeZone);
  return `${pad(w.hour)}:${pad(w.minute)}`;
}

/** "8 h 45 min", "45 min", "3 h". */
export function lengthText(minutes: number): string {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h ? `${h} h` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ");
}

/* ── The sky ── */

/** The top of the sky and the air at the horizon, by the height of the sun in degrees. */
const SKY: [number, string, string][] = [
  [-18, "#0b1233", "#161f47"],
  [-12, "#131d4c", "#2c3468"],
  [-6, "#2a3b7a", "#80618f"],
  [-2, "#4a62a2", "#d58c80"],
  [1, "#6484bd", "#f3aa72"],
  [5, "#79a6d8", "#f8d29c"],
  [14, "#68adea", "#cde6f5"],
  [40, "#4595e4", "#b3dbf7"],
];
const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)).join(" ")})`;
export function skyAt(altitude: number): { top: string; low: string } {
  const i = SKY.findIndex(([deg]) => altitude < deg);
  if (i === 0) return { top: SKY[0]![1], low: SKY[0]![2] };
  if (i < 0) return { top: SKY.at(-1)![1], low: SKY.at(-1)![2] };
  const [a, b] = [SKY[i - 1]!, SKY[i]!];
  const t = (altitude - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t) };
}

/** How it looks outside, in words, for a time that is read out. */
export const lightWord = (altitude: number) => (altitude >= -0.833 ? "in daylight" : altitude >= -6 ? "at twilight" : "in the dark");
