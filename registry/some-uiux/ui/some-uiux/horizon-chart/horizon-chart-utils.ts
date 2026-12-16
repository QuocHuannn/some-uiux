/** Pure helpers for Horizon Chart: extent, sort orders, band opacities, extremes and the area path. No React. */

export interface HorizonSeries {
  /** Stable key: a row keeps it across sorts. */
  id: string;
  name: string;
  /** One signed value per day: the distance from the row's baseline (12 is 12% above, -8 is 8% below). */
  values: number[];
}

export interface HorizonDay {
  /** Short label, such as "Aug 3". */
  short: string;
  /** For the readout and read aloud: "Monday, August 3". */
  long: string;
}

export type HorizonSort = "name" | "peak" | "latest";
export type HorizonBands = 1 | 2 | 3 | 4;

/** The biggest distance in the data, up to the next multiple of 12, so one to four bands all get whole-number steps. */
export function defaultExtent(series: HorizonSeries[]): number {
  const hi = Math.max(0, ...series.flatMap((s) => s.values.map(Math.abs)));
  return Math.max(12, Math.ceil(hi / 12) * 12);
}

const peakOf = (values: number[]) => values.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);

export function sortRows(series: HorizonSeries[], sort: HorizonSort): HorizonSeries[] {
  const out = [...series];
  if (sort === "name") return out.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "peak") return out.sort((a, b) => Math.abs(peakOf(b.values)) - Math.abs(peakOf(a.values)));
  return out.sort((a, b) => (b.values[b.values.length - 1] ?? 0) - (a.values[a.values.length - 1] ?? 0));
}

/**
 * Opacity of each of the four stacked layers for a (possibly fractional, mid-spring) band count, so the colour where
 * layers 0..k overlap reaches (k + 1) / bands of full strength: o_k = (A_k - A_k-1) / (1 - A_k-1). Layers past the band
 * count only cover values beyond the extent; they get full strength.
 */
export function layerOpacities(bands: number): number[] {
  const out: number[] = [];
  let prev = 0;
  for (const want of bandStrengths(bands)) {
    out.push(prev >= 1 ? 1 : Math.min(1, Math.max(0, (want - prev) / (1 - prev))));
    prev = Math.max(prev, want);
  }
  return out;
}

/** How strong the colour is where layers 0..k overlap, for k = 0..3: from 30% in the first band to 94% in the last. */
export function bandStrengths(bands: number): number[] {
  const span = Math.max(1, bands - 1);
  return [0, 1, 2, 3].map((k) => (bands <= 1 ? 0.6 : Math.min(0.94, 0.3 + 0.64 * Math.min(1, k / span))));
}

/** The highest and lowest value with their day index. */
export function extremes(values: number[]): { hi: number; hiAt: number; lo: number; loAt: number } {
  let hi = -Infinity;
  let lo = Infinity;
  let hiAt = 0;
  let loAt = 0;
  values.forEach((v, i) => {
    if (v > hi) [hi, hiAt] = [v, i];
    if (v < lo) [lo, loAt] = [v, i];
  });
  return { hi, hiAt, lo, loAt };
}

/** The filled area of one side in a box `n - 1` wide and 1 tall: 0 at the bottom, `extent` at the top, clamped. */
export function sidePath(values: number[], extent: number, side: 1 | -1): string {
  const last = values.length - 1;
  if (last < 1) return "";
  let d = "M0,1";
  values.forEach((v, i) => {
    const f = Math.min(1, Math.max(0, (side * v) / extent));
    d += `L${i},${(1 - f).toFixed(4)}`;
  });
  return `${d}L${last},1Z`;
}
