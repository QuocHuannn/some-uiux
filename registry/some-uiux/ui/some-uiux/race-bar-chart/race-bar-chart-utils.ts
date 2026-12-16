/** @registry part-of="race-bar-chart" */
/** Pure helpers for Race Bar Chart: the value matrix, values at a continuous clock, ranking and axis ticks. No React. */

import { niceTicks } from "../chart/chart-utils";

export interface RaceItem {
  /** Stable key: a bar keeps its identity, colour and spring across periods. */
  id: string;
  label: string;
  /** Id of a group in `groups`; it decides the bar's colour. */
  group?: string;
}

export interface RaceFrame {
  /** The period's name, shown large over the bars and on the timeline: "March", "2026", "Week 12". */
  period: string;
  /** Value per item id. A missing id counts as zero. */
  values: Record<string, number>;
}

export interface RaceGroup {
  id: string;
  label: string;
}

/** One row per frame, one column per item, in item order; non-finite or missing values become 0. */
export function valueMatrix(items: RaceItem[], frames: RaceFrame[]): Float64Array[] {
  return frames.map((f) => {
    const row = new Float64Array(items.length);
    items.forEach((it, i) => {
      const v = f.values[it.id];
      row[i] = typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0;
    });
    return row;
  });
}

/** Every item's value at a continuous clock: linear between the two frames around it. Writes into `out`. */
export function valuesAt(matrix: Float64Array[], clock: number, out: Float64Array): Float64Array {
  const last = matrix.length - 1;
  if (last < 0) return out.fill(0);
  const c = Math.min(last, Math.max(0, clock));
  const f0 = Math.floor(c);
  const f1 = Math.min(last, f0 + 1);
  const t = c - f0;
  const a = matrix[f0]!;
  const b = matrix[f1]!;
  for (let i = 0; i < out.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * t;
  return out;
}

/** Item indices from the largest value to the smallest; ties keep item order, so equal bars never swap back and forth. */
export function rankOrder(values: Float64Array): number[] {
  return Array.from(values, (_, i) => i).sort((a, b) => values[b]! - values[a]! || a - b);
}

/** Round ticks inside (0, max], at most `count` of them. */
export function raceTicks(max: number, count: number): number[] {
  if (!(max > 0)) return [];
  return niceTicks(0, max, count).filter((t) => t > 0 && t <= max * 1.0001);
}

/** The index of the period a clock reads as: the nearest frame. */
export const periodAt = (clock: number, frames: number) => Math.min(Math.max(0, frames - 1), Math.max(0, Math.round(clock)));
