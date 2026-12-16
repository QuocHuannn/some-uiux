/** Pure helpers for Connected Scatter: the Catmull-Rom curve, its samples, and axis ticks. No React. */

export interface ScatterPoint {
  /** The period it stands for: "Mar 2025". */
  label: string;
  x: number;
  y: number;
}

export interface ScatterNote {
  /** Index of the point the note labels. */
  index: number;
  text: string;
  /** Which side of the point the note sits on. Default "right". */
  side?: "left" | "right";
}

export interface ScatterSeries {
  id: string;
  name: string;
  /** In time order. Every series has the same number of points, so a switch morphs point by point. */
  points: ScatterPoint[];
  notes?: ScatterNote[];
}

export interface ScatterAxis {
  /** Short name for the readout and the table: "CAC". */
  name: string;
  /** Printed along the axis: "Customer acquisition cost". */
  title: string;
  min: number;
  max: number;
  /** Gridline step. */
  step: number;
}

export interface XY {
  x: number;
  y: number;
}

/** Samples per segment between two months: the head looks up a sample instead of solving the curve. */
export const SAMPLES = 24;

/** The curve through every point as cubic Béziers (Catmull-Rom, ends repeated), sampled SAMPLES times a segment. */
export function sampleCurve(pts: XY[]): XY[] {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const out: XY[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(n - 1, i + 2)]!;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    for (let s = 0; s < SAMPLES; s++) {
      const t = s / SAMPLES;
      const a = (1 - t) ** 3;
      const b = 3 * (1 - t) ** 2 * t;
      const c = 3 * (1 - t) * t * t;
      const d = t ** 3;
      out.push({ x: a * p1.x + b * c1.x + c * c2.x + d * p2.x, y: a * p1.y + b * c1.y + c * c2.y + d * p2.y });
    }
  }
  out.push(pts[n - 1]!);
  return out;
}

/** The point on the sampled curve at a fractional month index. */
export function sampleAt(samples: XY[], u: number): XY {
  const f = Math.max(0, Math.min(samples.length - 1, u * SAMPLES));
  const i = Math.floor(f);
  const a = samples[i]!;
  const b = samples[Math.min(samples.length - 1, i + 1)]!;
  const k = f - i;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** Path data through samples `from` to `to` (fractional month indices), ending exactly on the fractional point. */
export function subPath(samples: XY[], from: number, to: number): string {
  if (samples.length < 2 || to <= from) return "";
  const s = sampleAt(samples, from);
  let d = `M${s.x.toFixed(1)},${s.y.toFixed(1)}`;
  for (let i = Math.ceil(from * SAMPLES + 1e-9); i < to * SAMPLES; i++) d += `L${samples[i]!.x.toFixed(1)},${samples[i]!.y.toFixed(1)}`;
  const e = sampleAt(samples, to);
  return `${d}L${e.x.toFixed(1)},${e.y.toFixed(1)}`;
}

export function axisTicks(a: ScatterAxis): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(a.min / a.step) * a.step; v <= a.max + 1e-9; v += a.step) out.push(Number(v.toPrecision(12)));
  return out;
}

export const lerpPts = <T extends XY>(from: T[], to: T[], t: number): XY[] => to.map((b, i) => {
  const a = from[i] ?? b;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
});
