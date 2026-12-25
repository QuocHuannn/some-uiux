/** @registry part-of="ridgeline" */
/** Pure statistics for Ridgeline: quartiles, Silverman's bandwidth, a Gaussian kernel density and round axis steps. No React. */

/** Density samples across the value domain: every ridge has the same count, so any ridge morphs into any other. */
export const SAMPLES = 96;

export interface RidgeStats {
  q1: number;
  median: number;
  q3: number;
  min: number;
  max: number;
  n: number;
  sorted: number[];
}

/** A density curve: values on the shared domain and heights 0..1 (scaled to the tallest peak of all ridges), plus the row it sits on. */
export interface RidgeShape {
  xs: number[];
  ys: number[];
  row: number;
  q1: number;
  median: number;
  q3: number;
}

// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/ridgeline/ridgeline.tsx via https://uiarc.dev/r/ridgeline.json (fetched 2026-12-15).

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at);
  const hi = Math.ceil(at);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (at - lo);
}

export function statsOf(values: number[]): RidgeStats {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return { sorted, n: sorted.length, min: sorted[0] ?? 0, max: sorted[sorted.length - 1] ?? 0, q1: quantile(sorted, 0.25), median: quantile(sorted, 0.5), q3: quantile(sorted, 0.75) };
}

/** Silverman's rule of thumb for the kernel width. */
export function silverman(s: RidgeStats): number {
  if (s.n < 2) return Math.abs(s.median) * 0.05 || 1;
  const mean = s.sorted.reduce((a, v) => a + v, 0) / s.n;
  const sd = Math.sqrt(s.sorted.reduce((a, v) => a + (v - mean) ** 2, 0) / (s.n - 1));
  const spread = Math.min(sd, (s.q3 - s.q1) / 1.34 || sd);
  return Math.max(1e-6, 0.9 * (spread || Math.max(1e-6, Math.abs(mean) * 0.05) || 1) * Math.pow(s.n, -0.2));
}

/** A round step (1, 2 or 5 times a power of ten) that splits `span` into about `count` parts. */
export function niceStep(span: number, count: number): number {
  const raw = span / Math.max(1, count) || 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = raw / power;
  return (unit >= 5 ? 5 : unit >= 2 ? 2 : 1) * power;
}

/** A Gaussian kernel density of the values, sampled across [lo, hi]. */
export function density(s: RidgeStats, lo: number, hi: number, bandwidth: number): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  const norm = 1 / (Math.max(1, s.n) * bandwidth * Math.sqrt(2 * Math.PI));
  for (let i = 0; i < SAMPLES; i++) {
    const x = lo + ((hi - lo) * i) / (SAMPLES - 1);
    let sum = 0;
    for (const v of s.sorted) {
      const u = (x - v) / bandwidth;
      if (u > -5 && u < 5) sum += Math.exp(-0.5 * u * u);
    }
    xs.push(x);
    ys.push(sum * norm);
  }
  return { xs, ys };
}

/** The height of a shape at value `x`, interpolated between samples (0 outside it). */
export function heightAt(shape: RidgeShape, x: number): number {
  const { xs, ys } = shape;
  if (x <= xs[0]! || x >= xs[xs.length - 1]!) return 0;
  let i = 1;
  while (i < xs.length - 1 && xs[i]! < x) i++;
  const t = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]! || 1);
  return mix(ys[i - 1]!, ys[i]!, t);
}
