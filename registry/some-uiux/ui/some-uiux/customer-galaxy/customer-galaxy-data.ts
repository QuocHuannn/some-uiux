/** Sample data for the Customer Galaxy: 1,600 customers of a usage-billed API, seeded so every render is the same. */

export type GalaxyTrend = "new" | "growing" | "flat" | "shrinking";

export interface GalaxyCustomer {
  id: string;
  name: string;
  /** Monthly spend in the display currency. Sets the dot size. */
  spend: number;
  tier: string;
  market: string;
  trend: GalaxyTrend;
  /** Year the customer signed up. */
  since: number;
}

export interface GalaxyGrouping {
  id: string;
  label: string;
  /** Group key of a customer; undefined means "all in one spiral". */
  key?: (c: GalaxyCustomer) => string;
  /** Group order; groups not listed follow by spend. */
  order?: string[];
}

export const TREND_LABEL: Record<GalaxyTrend, string> = { new: "New", growing: "Growing", flat: "Flat", shrinking: "Shrinking" };
export const TRENDS: GalaxyTrend[] = ["new", "growing", "flat", "shrinking"];

export const SAMPLE_GROUPINGS: GalaxyGrouping[] = [
  { id: "all", label: "All" },
  { id: "tier", label: "Tier", key: (c) => c.tier, order: ["Enterprise", "Business", "Team", "Starter"] },
  { id: "market", label: "Market", key: (c) => c.market },
  { id: "trend", label: "Trend", key: (c) => TREND_LABEL[c.trend], order: ["New", "Growing", "Flat", "Shrinking"] },
];

/** A small seeded generator, so the sample is identical on the server and in the browser. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Amber", "Basalt", "Cedar", "Dune", "Ember", "Fjord", "Garnet", "Harbor", "Indigo", "Juniper", "Kestrel", "Lumen", "Marlin", "Nimbus", "Orchard", "Pylon", "Quarry", "Rowan", "Saffron", "Tundra", "Umber", "Vale", "Willow", "Yarrow", "Zephyr", "Alder", "Bramble", "Cobalt", "Delta", "Fennel"];
const SECOND = ["Labs", "Health", "Freight", "Studio", "Bank", "Robotics", "Learning", "Foods", "Energy", "Logistics", "Media", "Works", "Analytics", "Travel", "Legal", "Retail", "Games", "Mobility", "Insure", "Clinics"];
const TIERS: { name: string; share: number; lo: number; hi: number }[] = [
  { name: "Starter", share: 0.55, lo: 20, hi: 160 },
  { name: "Team", share: 0.3, lo: 160, hi: 900 },
  { name: "Business", share: 0.11, lo: 900, hi: 5200 },
  { name: "Enterprise", share: 0.04, lo: 5200, hi: 38000 },
];
const MARKETS: [string, number][] = [
  ["North America", 0.34],
  ["Europe", 0.29],
  ["Asia Pacific", 0.21],
  ["Latin America", 0.1],
  ["Middle East & Africa", 0.06],
];

function pick<T>(rand: () => number, list: [T, number][]): T {
  let x = rand();
  for (const [v, w] of list) {
    if ((x -= w) <= 0) return v;
  }
  return list[list.length - 1][0];
}

/** Builds `n` sample customers. */
export function buildCustomers(n = 1600, seed = 11): GalaxyCustomer[] {
  const rand = seeded(seed);
  const out: GalaxyCustomer[] = [];
  const seen = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const tier = pick(
      rand,
      TIERS.map((t) => [t, t.share]),
    );
    // Spend is skewed low inside each tier.
    const spend = Math.round(tier.lo + (tier.hi - tier.lo) * Math.pow(rand(), 2.2));
    const trend = pick<GalaxyTrend>(rand, [
      ["new", 0.12],
      ["growing", 0.24],
      ["flat", 0.5],
      ["shrinking", 0.14],
    ]);
    const base = `${FIRST[Math.floor(rand() * FIRST.length)]} ${SECOND[Math.floor(rand() * SECOND.length)]}`;
    // Names repeat across 600 combinations; number the repeats so every name is unique.
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    const name = count > 1 ? `${base} ${count}` : base;
    out.push({ id: `c${i}`, name, spend, tier: tier.name, market: pick(rand, MARKETS), trend, since: trend === "new" ? 2026 : 2019 + Math.floor(rand() * 7) });
  }
  return out;
}

export const SAMPLE_CUSTOMERS: GalaxyCustomer[] = buildCustomers();
