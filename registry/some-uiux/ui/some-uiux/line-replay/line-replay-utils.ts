/** Pure helpers for Line Replay: interpolation, running peaks, moment effects and clock text. No React. */

export interface ReplayPoint {
  /** Minutes from the start of the replay clock. Points need not be evenly spaced, but must be in time order. */
  time: number;
  value: number;
  /** A comparison drawn in full as a quiet dashed line. Leave it out of every point to hide it. */
  baseline?: number;
}

export type ReplayMomentKind = "launch" | "press" | "email" | "incident" | "milestone";

export interface ReplayMoment {
  id: string;
  /** On the same clock as the points. */
  time: number;
  title: string;
  /** One short line under the title. */
  detail?: string;
  kind: ReplayMomentKind;
}

/** Index of the last point at or before `t` (0 when `t` is before the first). */
export function indexAt(data: ReplayPoint[], t: number): number {
  let lo = 0;
  let hi = data.length - 1;
  if (hi < 0 || t <= data[0]!.time) return 0;
  if (t >= data[hi]!.time) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (data[mid]!.time <= t) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** A field at time `t`, straight-line between the points either side. */
export function fieldAt(data: ReplayPoint[], t: number, field: "value" | "baseline"): number | null {
  if (!data.length) return null;
  const i = indexAt(data, t);
  const a = data[i]!;
  const b = data[Math.min(data.length - 1, i + 1)]!;
  const va = a[field];
  const vb = b[field];
  if (va === undefined || vb === undefined) return null;
  if (b.time === a.time) return va;
  const k = Math.min(1, Math.max(0, (t - a.time) / (b.time - a.time)));
  return va + (vb - va) * k;
}

/** For each point, the index of the highest value up to and including it. */
export function runningPeaks(data: ReplayPoint[]): number[] {
  const out: number[] = [];
  let best = 0;
  data.forEach((p, i) => {
    if (p.value > data[best]!.value) best = i;
    out.push(best);
  });
  return out;
}

export const EFFECT_WINDOW: Record<"rise" | "dip", number> = { rise: 60, dip: 20 };

/**
 * What followed a moment: for an incident the deepest dip within 20 minutes as a share of the value at the moment,
 * otherwise the change over the next hour. `until` is when that window has fully played.
 */
export function momentEffect(data: ReplayPoint[], m: ReplayMoment): { type: "rise" | "dip"; amount: number; until: number } {
  const start = fieldAt(data, m.time, "value") ?? 0;
  if (m.kind === "incident") {
    const until = m.time + EFFECT_WINDOW.dip;
    let low = start;
    for (const p of data) if (p.time >= m.time && p.time <= until) low = Math.min(low, p.value);
    return { type: "dip", amount: start > 0 ? low / start - 1 : 0, until };
  }
  const until = m.time + EFFECT_WINDOW.rise;
  return { type: "rise", amount: (fieldAt(data, until, "value") ?? start) - start, until };
}

/** Minutes after midnight as a clock: 9:40 am, 12:05 pm. */
export function formatClock(minutes: number): string {
  const m = Math.round(minutes);
  const h24 = Math.floor(m / 60) % 24;
  const mm = String(((m % 60) + 60) % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${h24 < 12 ? "am" : "pm"}`;
}

/** Minutes after midnight as an hour: 6 am, noon, 6 pm. */
export function formatHour(minutes: number): string {
  const h24 = Math.floor(Math.round(minutes) / 60) % 24;
  if (h24 === 12) return "noon";
  if (h24 === 0) return "midnight";
  return `${h24 % 12} ${h24 < 12 ? "am" : "pm"}`;
}

export const formatCount = (v: number) => Math.round(v).toLocaleString("en-US");
