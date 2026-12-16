/** Pure helpers for Choropleth Explorer: types, stepped bins (quantile or split at zero), totals and ranks. No React. */

export interface ChoroplethShape {
  id: string;
  name: string;
  /** SVG path data in viewBox units (or, for subregions, in their local grid). */
  d: string;
}

export interface ChoroplethRegion extends ChoroplethShape {
  /** Subregions in a local grid placed at origin [x, y, unit]: local (u, v) sits at (x + u * unit, y + v * unit). */
  children?: { origin: [number, number, number]; shapes: ChoroplethShape[] };
}

/** Shapes of one area, such as a country. */
export interface ChoroplethGeography {
  id: string;
  /** "United States". */
  name: string;
  /** Plural noun for the regions: "states". */
  regionNoun: string;
  /** Plural noun for subregions: "counties". */
  subregionNoun?: string;
  viewBox: [number, number];
  regions: ChoroplethRegion[];
}

/** Values by region or subregion id, then by metric id. null or a missing value means no data. */
export type ChoroplethValues = Record<string, Record<string, number | null | undefined>>;

export interface ChoroplethMap extends ChoroplethGeography {
  data: ChoroplethValues;
  /** Metrics for this area only (same ids as the shared ones), such as amounts in a local currency. */
  metrics?: ChoroplethMetric[];
}

export interface ChoroplethMetric {
  id: string;
  /** In the switch: "Revenue". */
  label: string;
  /** Over the map: "Total revenue". */
  headline: string;
  format: (v: number) => string;
  /** "sequential" steps one hue from low to high; "diverging" splits at zero with a second hue below. */
  scale: "sequential" | "diverging";
  /** How the headline combines the regions in view. Default "sum". */
  total?: "sum" | "mean";
}

export interface Bin {
  /** Inclusive lower and upper edge. */
  lo: number;
  hi: number;
  /** Strength 0 to 1 and side: 1 above zero (or sequential), -1 below. */
  strength: number;
  side: 1 | -1;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Two significant digits, so legend edges read as round numbers. */
export function round2(v: number): number {
  if (v === 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(Math.abs(v))) - 1);
  return Math.round(v / p) * p;
}

function quantileEdges(sorted: number[], k: number): number[] {
  const out: number[] = [];
  for (let i = 1; i < k; i++) {
    const at = (sorted.length - 1) * (i / k);
    const lo = Math.floor(at);
    const v = sorted[lo]! + (sorted[Math.min(sorted.length - 1, lo + 1)]! - sorted[lo]!) * (at - lo);
    out.push(round2(v));
  }
  return [...new Set(out)];
}

/**
 * Stepped bins for the values in view: five quantile steps for a sequential metric; for a diverging one up to three
 * steps on each side of zero. Edges are rounded to two significant digits and never repeat.
 */
export function makeBins(values: number[], scale: "sequential" | "diverging"): Bin[] {
  const xs = values.filter(isNum).sort((a, b) => a - b);
  if (!xs.length) return [];
  const lo = xs[0]!;
  const hi = xs[xs.length - 1]!;
  const build = (part: number[], from: number, to: number, side: 1 | -1, k: number): Bin[] => {
    if (!part.length) return [];
    const edges = quantileEdges(part, Math.min(k, part.length)).filter((e) => e > from && e < to);
    const bounds = [from, ...edges, to];
    const n = bounds.length - 1;
    return bounds.slice(0, -1).map((b, i) => ({ lo: b, hi: bounds[i + 1]!, strength: n === 1 ? 0.7 : 0.25 + (0.7 * i) / (n - 1), side }));
  };
  if (scale === "sequential") return build(xs, lo, hi, 1, 5);
  const neg = xs.filter((v) => v < 0).map((v) => -v).sort((a, b) => a - b);
  const pos = xs.filter((v) => v >= 0);
  const below = build(neg, 0, -lo, -1, 3).map((b) => ({ ...b, lo: -b.hi, hi: -b.lo })).reverse();
  const above = build(pos, 0, Math.max(0, hi), 1, 3);
  return [...below, ...above];
}

/** Index of the bin a value falls in, or -1 for no data. */
export function binOf(bins: Bin[], v: number | null | undefined): number {
  if (!isNum(v) || !bins.length) return -1;
  // Zero belongs to the side above it on a diverging scale.
  const i = bins.findIndex((b) => v <= b.hi && (b.side === 1 || v < 0));
  return i < 0 ? bins.length - 1 : i;
}

export function totalOf(values: (number | null | undefined)[], how: "sum" | "mean" = "sum"): number | null {
  const xs = values.filter(isNum);
  if (!xs.length) return null;
  const s = xs.reduce((a, b) => a + b, 0);
  return how === "mean" ? s / xs.length : s;
}

/** Rows ranked by value, highest first; no data last, by name. */
export function rankRows<T extends { id: string; name: string }>(rows: T[], valueOf: (r: T) => number | null | undefined): { row: T; value: number | null; rank: number | null }[] {
  const withV = rows.map((row) => ({ row, value: isNum(valueOf(row)) ? (valueOf(row) as number) : null }));
  withV.sort((a, b) => (a.value === null ? (b.value === null ? a.row.name.localeCompare(b.row.name) : 1) : b.value === null ? -1 : b.value - a.value));
  let rank = 0;
  return withV.map((r) => ({ ...r, rank: r.value === null ? null : ++rank }));
}
