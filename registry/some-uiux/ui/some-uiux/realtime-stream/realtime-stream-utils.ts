/** @registry part-of="realtime-stream" */
/** Pure helpers for Realtime Stream: searching the feed by time, the value at any time, the axis range and clock labels. No React. */

import { niceTicks } from "../chart/chart-utils";

export interface StreamPoint {
  /** Time in ms (epoch or any clock that only goes up). Points arrive in ascending t. */
  t: number;
  value: number;
  /** Flag a reading as unusual: true draws a marker, a string also names it ("Throttled", "Retry storm"). */
  anomaly?: boolean | string;
}

/** Index of the first point at or after `t` (points.length when none). */
export function lowerBound(points: StreamPoint[], t: number): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid]!.t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The value at time `t`: linear between the readings around it, held flat past either end. */
export function valueAt(points: StreamPoint[], t: number): number | null {
  if (!points.length) return null;
  const i = lowerBound(points, t);
  if (i <= 0) return points[0]!.value;
  if (i >= points.length) return points[points.length - 1]!.value;
  const a = points[i - 1]!;
  const b = points[i]!;
  const span = b.t - a.t || 1;
  return a.value + ((b.value - a.value) * (t - a.t)) / span;
}

/** Round bounds around the visible values with a little headroom, fixed ends winning. */
export function streamRange(values: number[], min?: number, max?: number): [number, number] {
  if (!values.length) return [min ?? 0, max ?? 1];
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.15;
  lo = min ?? lo - pad;
  hi = max ?? hi + pad;
  if (min === undefined && lo < 0 && Math.min(...values) >= 0) lo = 0;
  const t = niceTicks(lo, hi, 4);
  return [min ?? t[0] ?? lo, max ?? t[t.length - 1] ?? hi];
}

const two = (n: number) => String(n).padStart(2, "0");
/** HH:MM:SS in local time. */
export const clockTime = (t: number) => {
  const d = new Date(t);
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};

/** A marker's pop: 0 to 1 with one overshoot, from its age in ms. */
export function popScale(age: number, ms = 320): number {
  const x = Math.min(1, Math.max(0, age / ms));
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
}
