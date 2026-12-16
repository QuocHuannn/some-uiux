import type { UsageMetric, UsagePeriod } from "@/components/ui/some-uiux/usage-forecast/usage-forecast";

/** A deterministic generator, so the server and the browser draw the same readings. */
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

/** Cumulative readings: a daily base with a weekend dip, a gentle climb and noise. Dec 1, 2026 is a Tuesday. */
function readings(days: number, base: number, climb: number, noise: number, seed: number): number[] {
  const rnd = seeded(seed);
  const out: number[] = [];
  let total = 0;
  for (let d = 0; d < days; d++) {
    const weekday = (d + 2) % 7;
    const weekend = weekday === 0 || weekday === 6 ? 0.62 : 1;
    total += base * weekend * (1 + climb * d) * (1 + (rnd() - 0.5) * noise);
    out.push(Math.round(total));
  }
  return out;
}

export const PERIOD: UsagePeriod = { start: "2026-12-01", days: 31 };
const TODAY = 17;

export const METRICS: UsageMetric[] = [
  { id: "requests", label: "Requests", unit: "requests", readings: readings(TODAY, 1_520_000, 0.012, 0.3, 7), budget: 40_000_000, budgetStep: 1_000_000, budgetMin: 10_000_000, budgetMax: 90_000_000, price: { per: 1000, rate: 0.18, unitLabel: "1k requests" } },
  {
    id: "egress",
    label: "Egress",
    unit: "GB",
    readings: readings(TODAY, 96, 0.01, 0.4, 19),
    budget: 3_000,
    budgetStep: 50,
    budgetMin: 500,
    budgetMax: 6_000,
    price: { per: 1, rate: 0.09, unitLabel: "GB" },
    format: (n) => `${Math.round(n).toLocaleString("en-US")} GB`,
  },
  { id: "runs", label: "Agent runs", unit: "runs", readings: readings(TODAY, 2_900, 0.004, 0.35, 31), budget: 120_000, budgetStep: 2_000, alerts: [{ at: 0.5, on: true }, { at: 0.75, on: true }, { at: 1, on: true }] },
];
