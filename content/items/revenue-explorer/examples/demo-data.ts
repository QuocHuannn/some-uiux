import type { RevenueMonth } from "@/components/ui/some-uiux/revenue-explorer/revenue-explorer";

/** A deterministic generator, so the server and the browser draw the same months. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Thirty months of an invented B2B product, June 2024 to November 2026: new business climbs with a summer and a
 * December lull, expansion follows the base, and churn sits between 1.3 and 2.1% of the month's opening MRR, with a bad
 * spring in 2025 after a price change.
 */
function build(): RevenueMonth[] {
  const rnd = seeded(42);
  const out: RevenueMonth[] = [];
  let mrr = 642_000;
  for (let i = 0; i < 30; i++) {
    const y = 2024 + Math.floor((5 + i) / 12);
    const m = ((5 + i) % 12) + 1;
    const lull = m === 8 ? 0.78 : m === 12 ? 0.7 : m === 1 ? 0.88 : 1;
    const fresh = Math.round((52_000 + i * 1_900) * lull * (0.88 + rnd() * 0.24));
    const expansion = Math.round(mrr * (0.017 + rnd() * 0.008));
    const priceShock = y === 2025 && m >= 3 && m <= 5 ? 0.006 : 0;
    const churn = Math.round(mrr * (0.013 + rnd() * 0.005 + priceShock));
    mrr = mrr + fresh + expansion - churn;
    out.push({ month: `${y}-${String(m).padStart(2, "0")}`, mrr, new: fresh, expansion, churn });
  }
  return out;
}

export const MONTHS = build();
