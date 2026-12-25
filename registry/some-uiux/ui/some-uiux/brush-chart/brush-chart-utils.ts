/** @registry part-of="brush-chart" */
/** Pure helpers for BrushChart: the value scale, calendar ticks, a binary search, a decimating line and the seven-point trend. No React. */

export const DAY = 86_400_000;

export interface TimePoint {
  t: number;
  value: number;
}
export interface TrendPoint extends TimePoint {
  low: number;
  high: number;
}

// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/brush-chart/brush-chart.tsx via https://uiarc.dev/r/brush-chart.json (fetched 2026-12-15).

const clean = (v: number) => Number(v.toPrecision(12));
const utc = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o });
const dayTick = utc({ month: "short", day: "numeric" });
const monthTick = utc({ month: "short" });
const yearTick = utc({ year: "numeric" });

/** Gridlines from zero: the smallest step of 1, 2, 2.5 or 5 that covers `high` in five rows or fewer. */
export function niceTop(high: number): { top: number; step: number } {
  const hi = Math.max(high, 1);
  const magnitude = 10 ** Math.floor(Math.log10(hi / 4));
  for (const f of [1, 2, 2.5, 5, 10]) {
    const step = f * magnitude;
    const top = Math.ceil(hi / step) * step;
    if (top / step <= 5 + 1e-9) return { top: clean(top), step: clean(step) };
  }
  return { top: hi, step: hi / 4 };
}

/** Calendar ticks that fit the width (one per 76px at most): days, weeks, then months, quarters and years, each on a real boundary. */
export function timeTicks(start: number, end: number, width: number): { t: number; label: string }[] {
  const room = Math.max(2, Math.floor(width / 76));
  const span = end - start;
  for (const days of [1, 2, 7, 14]) {
    if (span / (days * DAY) > room) continue;
    const ticks: { t: number; label: string }[] = [];
    let t = Math.ceil(start / DAY) * DAY;
    if (days >= 7) while (new Date(t).getUTCDay() !== 1) t += DAY;
    for (; t <= end; t += days * DAY) ticks.push({ t, label: dayTick.format(t) });
    return ticks;
  }
  for (const months of [1, 2, 3, 6, 12]) {
    if (span / (months * 30.44 * DAY) > room) continue;
    const ticks: { t: number; label: string }[] = [];
    const first = new Date(start);
    let y = first.getUTCFullYear();
    let m = first.getUTCMonth() + (first.getUTCDate() > 1 || first.getUTCHours() > 0 ? 1 : 0);
    for (;;) {
      y += Math.floor(m / 12);
      m %= 12;
      const t = Date.UTC(y, m, 1);
      if (t > end) break;
      if (m % months === 0) ticks.push({ t, label: m === 0 ? yearTick.format(t) : monthTick.format(t) });
      m += 1;
    }
    return ticks;
  }
  const ticks: { t: number; label: string }[] = [];
  for (let y = new Date(start).getUTCFullYear() + 1; Date.UTC(y, 0, 1) <= end; y++) ticks.push({ t: Date.UTC(y, 0, 1), label: String(y) });
  return ticks;
}

/** The first index at or after `t`. */
export function lowerBound(points: TimePoint[], t: number): number {
  let lo = 0;
  let hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid]!.t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** A line through points [from, to). Past two points per pixel, each pixel column keeps only its low and high, so spikes survive. */
export function timeLine(points: TimePoint[], from: number, to: number, x: (t: number) => number, y: (v: number) => number, width: number): string {
  const slice = points.slice(Math.max(0, from), Math.min(points.length, to));
  if (!slice.length) return "";
  const parts: string[] = [];
  const push = (p: TimePoint) => parts.push(`${x(p.t).toFixed(1)},${y(p.value).toFixed(1)}`);
  if (slice.length <= width * 2) slice.forEach(push);
  else {
    let column = -1;
    let low: TimePoint | null = null;
    let high: TimePoint | null = null;
    const flush = () => {
      if (!low || !high) return;
      if (low === high) push(low);
      else (low.t < high.t ? [low, high] : [high, low]).forEach(push);
    };
    for (const p of slice) {
      const at = Math.floor(x(p.t));
      if (at !== column) {
        flush();
        column = at;
        low = high = p;
        continue;
      }
      if (p.value < low!.value) low = p;
      if (p.value > high!.value) high = p;
    }
    flush();
  }
  return `M${parts.join("L")}`;
}

/** A centred seven-point average with its low-to-high band (averaged once more so its edges ease instead of stepping). */
export function trendOf(points: TimePoint[]): TrendPoint[] {
  const around = (i: number) => {
    const out: number[] = [];
    for (let at = Math.max(0, i - 3); at <= Math.min(points.length - 1, i + 3); at++) out.push(at);
    return out;
  };
  const raw = points.map((_, i) => {
    const vs = around(i).map((at) => points[at]!.value);
    return { value: vs.reduce((s, v) => s + v, 0) / vs.length, low: Math.min(...vs), high: Math.max(...vs) };
  });
  return points.map((p, i) => {
    const near = around(i);
    return { t: p.t, value: raw[i]!.value, low: near.reduce((s, at) => s + raw[at]!.low, 0) / near.length, high: near.reduce((s, at) => s + raw[at]!.high, 0) / near.length };
  });
}
