/** Response-time samples per region for the ridgeline examples. Deterministic: a fixed hash stands in for randomness. */
import type { RidgelineSeries } from "@/components/ui/some-uiux/ridgeline/ridgeline";

/** A repeatable value in (0, 1) for sample `i` of stream `k`. */
const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return Math.min(0.999, Math.max(0.001, x - Math.floor(x)));
};
/** A normal sample (Box-Muller) with mean `m` and spread `s`. */
const normal = (i: number, k: number, m: number, s: number) => m + s * Math.sqrt(-2 * Math.log(hash(i, k))) * Math.cos(2 * Math.PI * hash(i, k + 17));

/** `n` samples mixing two normal peaks: most requests fast, a share in a slow tail. */
export function samples(k: number, n: number, fast: [number, number], slow: [number, number], slowShare: number): number[] {
  return Array.from({ length: n }, (_, i) => Math.max(5, Math.round(hash(i, k + 40) < slowShare ? normal(i, k, slow[0], slow[1]) : normal(i, k, fast[0], fast[1]))));
}

const REGIONS = ["US East", "US West", "Europe", "India", "Japan", "Brazil", "Australia"];

export const PERIODS: Record<string, RidgelineSeries[]> = {
  before: REGIONS.map((label, k) => ({ id: label.toLowerCase().replace(/\s/g, "-"), label, values: samples(k, 180, [180 + k * 22, 40], [520 + k * 30, 90], 0.18 + (k % 3) * 0.05) })),
  after: REGIONS.map((label, k) => ({ id: label.toLowerCase().replace(/\s/g, "-"), label, values: samples(k + 9, 180, [140 + k * 12, 30], [330 + k * 18, 60], 0.08 + (k % 2) * 0.04) })),
};
