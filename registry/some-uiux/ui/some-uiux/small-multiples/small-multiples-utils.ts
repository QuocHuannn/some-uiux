/** Pure helpers for Small Multiples: growth, flat trends, sort orders, domains and ticks. No React. */

import { niceTicks } from "../chart/chart-utils";

export interface SmallMultiplesSeries {
  /** Stable key: a panel keeps it across sorts and data changes. */
  id: string;
  name: string;
  /** One value per period, oldest first. */
  values: number[];
}

export interface SmallMultiplesPeriod {
  /** On axes and in the growth line: "Nov 2025". */
  short: string;
  /** In the readout and read aloud: "November 2025". */
  long: string;
}

export type SmallMultiplesSort = "latest" | "growth" | "name";
export type SmallMultiplesScale = "independent" | "shared";

export type Domain = [number, number];

/** The change from `lag` periods before the last one (or the first value when the series is shorter) to the last. */
export function growthOf(values: number[], lag: number): { growth: number; from: number } {
  const last = values.length - 1;
  const from = Math.max(0, last - lag);
  const base = values[from] ?? 0;
  const end = values[last] ?? 0;
  return { growth: base !== 0 ? end / base - 1 : 0, from };
}

export function sortSeries(series: SmallMultiplesSeries[], sort: SmallMultiplesSort, lag: number): SmallMultiplesSeries[] {
  const out = [...series];
  if (sort === "name") return out.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "growth") return out.sort((a, b) => growthOf(b.values, lag).growth - growthOf(a.values, lag).growth);
  return out.sort((a, b) => (b.values[b.values.length - 1] ?? 0) - (a.values[a.values.length - 1] ?? 0));
}

/** Its own range with a tenth of headroom on each side, so the line never touches the edges. */
export function ownDomain(values: number[]): Domain {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.12;
  return [lo - pad, hi + pad];
}

/** Zero to a little over the largest value of any series: panels compare size. */
export function sharedDomain(series: SmallMultiplesSeries[]): Domain {
  const hi = Math.max(0, ...series.flatMap((s) => s.values));
  return [0, (hi || 1) * 1.08];
}

/** Two or three round ticks inside the domain, kept off the top and bottom edges. */
export function ticksIn([lo, hi]: Domain): number[] {
  const inset = (hi - lo) * 0.06;
  return niceTicks(lo, hi, 3).filter((t) => t >= lo + inset && t <= hi - inset);
}

/** Share from the top (0) to the bottom (100) of the plot for a value in a domain. */
export const yPct = (v: number, [lo, hi]: Domain) => (1 - (v - lo) / (hi - lo || 1)) * 100;
