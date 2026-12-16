/** @registry part-of="beeswarm" */
/** Pure helpers for Beeswarm: the x scale (linear or log), round ticks, and packing dots along a line without overlap. No React. */

import { niceTicks } from "../chart/chart-utils";

export interface BeeswarmDatum {
  /** Stable key: a dot keeps it when the metric, the rows or the filter change, so it flows to its new place. */
  id: string;
  label: string;
  /** Key of its entry in `categories`: its colour and legend toggle. */
  category: string;
  /** One number per metric key. */
  values: Record<string, number>;
  /** Attributes the swarm can split into rows by: { region: "Europe", plan: "Team" }. */
  groups?: Record<string, string>;
}

export interface BeeswarmMetric {
  key: string;
  label: string;
  /** "log" when values range over several powers of ten, such as revenue or request counts. Default "linear". */
  scale?: "linear" | "log";
  /** A value in the tooltip, the summary and the table. */
  format?: (value: number) => string;
  /** A label on the axis. Default: format. */
  formatTick?: (value: number) => string;
}

export interface BeeswarmCategory {
  key: string;
  label: string;
  /** Any CSS colour. Default: the chart hues in order. */
  color?: string;
}

export interface Scale {
  domain: [number, number];
  log: boolean;
  /** Value to a share of the width, 0 to 1. */
  at: (v: number) => number;
  /** A share of the width back to a value. */
  invert: (t: number) => number;
  ticks: number[];
}

/** A scale padded to round numbers: decades on a log scale, nice steps on a linear one. */
export function makeScale(values: number[], log: boolean, tickCount: number): Scale {
  const ok = values.filter((v) => Number.isFinite(v) && (!log || v > 0));
  if (log) {
    // Ends snap to 1, 2 or 5 times a power of ten, so a half-used decade does not leave a wide empty margin.
    const steps = (v: number) => {
      const p = 10 ** Math.floor(Math.log10(v));
      return [p, 2 * p, 5 * p, 10 * p];
    };
    const lo = ok.length ? [...steps(Math.min(...ok))].reverse().find((s) => s <= Math.min(...ok))! : 1;
    let hi = ok.length ? steps(Math.max(...ok)).find((s) => s >= Math.max(...ok))! : 10;
    if (hi <= lo) hi = lo * 10;
    const l0 = Math.log10(lo);
    const span = Math.log10(hi) - l0;
    const decades: number[] = [];
    for (let e = Math.floor(l0); e <= Math.ceil(Math.log10(hi)); e++) decades.push(10 ** e);
    // Up to about two decades: add the 2s and 5s between them so the axis is not bare.
    const ticks = span <= 2.2 ? decades.flatMap((d) => [d, d * 2, d * 5]) : decades;
    return {
      domain: [lo, hi],
      log: true,
      at: (v) => (Math.log10(Math.max(lo, v)) - l0) / span,
      invert: (t) => 10 ** (l0 + t * span),
      ticks: ticks.map((t) => Number(t.toPrecision(6))).filter((t) => t > lo * 1.0001 && t < hi * 0.9999),
    };
  }
  const lo0 = ok.length ? Math.min(...ok) : 0;
  const hi0 = ok.length ? Math.max(...ok) : 1;
  // Start at zero when the data starts near it, so a linear axis does not exaggerate small differences.
  const t = niceTicks(lo0 >= 0 && lo0 < hi0 * 0.25 ? 0 : lo0, hi0, tickCount);
  const lo = t[0] ?? 0;
  const hi = t[t.length - 1] ?? 1;
  const span = hi - lo || 1;
  return { domain: [lo, hi], log: false, at: (v) => (v - lo) / span, invert: (s) => lo + s * span, ticks: t.filter((x) => x > lo && x < hi) };
}

/**
 * Packs dots along a line: in x order, each dot takes the free spot nearest the centre line, checking only dots within
 * a diameter to its left. Returns offsets from the centre line and the largest offset used.
 */
export function packRow(xs: { id: string; x: number }[], radius: number, gap = 0.6): { ys: Map<string, number>; extent: number } {
  const d = radius * 2 + gap;
  const d2 = d * d;
  const order = [...xs].sort((a, b) => a.x - b.x);
  const placed: { x: number; y: number }[] = [];
  const ys = new Map<string, number>();
  let extent = 0;
  let from = 0;
  for (const p of order) {
    while (from < placed.length && p.x - placed[from]!.x >= d) from++;
    const near = placed.slice(from);
    const fits = (y: number) => near.every((q) => (p.x - q.x) ** 2 + (y - q.y) ** 2 >= d2 - 1e-6);
    let best = 0;
    if (!fits(0)) {
      const candidates: number[] = [];
      for (const q of near) {
        const h = Math.sqrt(Math.max(0, d2 - (p.x - q.x) ** 2));
        candidates.push(q.y + h, q.y - h);
      }
      candidates.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);
      best = candidates.find(fits) ?? 0;
    }
    placed.push({ x: p.x, y: best });
    ys.set(p.id, best);
    extent = Math.max(extent, Math.abs(best));
  }
  return { ys, extent };
}
