/** Made-up wholesale power prices for the candlestick examples. Deterministic: a fixed hash stands in for randomness. */
import type { Candle } from "@/components/ui/some-uiux/candlestick-chart/candlestick-chart";

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 57.3 + k * 419.1) * 31731.2381;
  return x - Math.floor(x);
};

/** A random walk of `n` periods from `start`: each opens at the last close, with wicks past the body. */
export function walk(n: number, k: number, start: number, step: number, drift: number, labelOf: (i: number) => string, volumeBase = 0): Candle[] {
  const out: Candle[] = [];
  let close = start;
  for (let i = 0; i < n; i++) {
    const open = close;
    close = Math.round((open + drift + step * (hash(i, k) - 0.5) * 2) * 100) / 100;
    const high = Math.round((Math.max(open, close) + step * 0.6 * hash(i, k + 3)) * 100) / 100;
    const low = Math.round((Math.min(open, close) - step * 0.6 * hash(i, k + 5)) * 100) / 100;
    out.push({ key: `${k}-${i}`, label: labelOf(i), open, high, low, close, volume: volumeBase ? Math.round(volumeBase * (0.45 + hash(i, k + 7))) : undefined });
  }
  return out;
}

const MONTH = ["Feb 2", "Feb 3", "Feb 4", "Feb 5", "Feb 6", "Feb 9", "Feb 10", "Feb 11", "Feb 12", "Feb 13", "Feb 16", "Feb 17", "Feb 18", "Feb 19", "Feb 20", "Feb 23", "Feb 24", "Feb 25", "Feb 26", "Feb 27"];
export const DAILY = walk(MONTH.length, 1, 84, 7, 0.6, (i) => MONTH[i]!, 3200);
export const HOURLY = walk(24, 2, 71, 9, -0.4, (i) => `${String(i).padStart(2, "0")}:00`, 140);
