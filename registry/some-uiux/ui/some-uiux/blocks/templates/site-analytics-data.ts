/** Sample data for the Site Analytics template: two sites of a small plant shop, 400 days of traffic and the shares that split it. */

export type SiteMetric = "people" | "sessions" | "orders" | "conversion";
export type SiteDimension = "page" | "channel" | "region";

export interface SiteRow {
  /** Row label, e.g. "/checkout" or "Email". */
  name: string;
  /** Share of traffic, 0–1; a dimension's shares add up to 1. */
  share: number;
  /** How much better or worse this row converts than average (1 = average). */
  convert: number;
  /** Optional short code shown before the name (country codes). */
  code?: string;
}

export interface SiteData {
  id: string;
  name: string;
  /** Daily totals, oldest first; the last entry is "today". */
  people: number[];
  sessions: number[];
  orders: number[];
  rows: Record<SiteDimension, SiteRow[]>;
}

export interface SavedView {
  id: string;
  name: string;
  range: string;
  filters: { dim: SiteDimension; value: string }[];
}

/** The last day of the sample series. Fixed, so the server and the browser agree. */
export const SAMPLE_TODAY = Date.UTC(2026, 11, 16);
export const DAYS = 400;

/** A small seeded generator, so the sample is the same on the server and in every browser. */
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

function series(seed: number, base: number, growth: number, spikes: [number, number][]) {
  const rand = seeded(seed);
  const people: number[] = [];
  const sessions: number[] = [];
  const orders: number[] = [];
  for (let d = 0; d < DAYS; d++) {
    const date = new Date(SAMPLE_TODAY - (DAYS - 1 - d) * 86400000);
    const dow = date.getUTCDay();
    const weekly = dow === 0 || dow === 6 ? 1.18 : dow === 1 ? 0.92 : 1;
    const season = 1 + 0.22 * Math.sin(((d - 60) / 365) * Math.PI * 2);
    let spike = 1;
    for (const [at, size] of spikes) spike += size * Math.exp(-((d - at) ** 2) / 6);
    const p = Math.round(base * (1 + (growth * d) / DAYS) * weekly * season * spike * (0.9 + rand() * 0.2));
    people.push(p);
    sessions.push(Math.round(p * (1.32 + rand() * 0.12)));
    orders.push(Math.round(p * (0.021 + rand() * 0.006) * (spike > 1.3 ? 1.25 : 1)));
  }
  return { people, sessions, orders };
}

export const SAMPLE_SITES: SiteData[] = [
  {
    id: "shop",
    name: "fernhouse.shop",
    ...series(3, 2600, 0.55, [
      [372, 1.4],
      [301, 0.6],
      [218, 0.5],
    ]),
    rows: {
      page: [
        { name: "/", share: 0.31, convert: 0.9 },
        { name: "/plants/monstera", share: 0.13, convert: 1.3 },
        { name: "/care-guides", share: 0.12, convert: 0.4 },
        { name: "/sale", share: 0.1, convert: 1.6 },
        { name: "/plants/olive-tree", share: 0.087, convert: 1.2 },
        { name: "/pots", share: 0.071, convert: 1 },
        { name: "/checkout", share: 0.07, convert: 3.2 },
        { name: "/gift-cards", share: 0.058, convert: 1.1 },
        { name: "/journal/winter-light", share: 0.05, convert: 0.3 },
      ],
      channel: [
        { name: "Search", share: 0.38, convert: 1 },
        { name: "Direct", share: 0.22, convert: 1.2 },
        { name: "Email", share: 0.15, convert: 1.9 },
        { name: "Social", share: 0.12, convert: 0.6 },
        { name: "Partners", share: 0.078, convert: 1.1 },
        { name: "Ads", share: 0.05, convert: 0.8 },
      ],
      region: [
        { name: "Netherlands", code: "NL", share: 0.27, convert: 1.1 },
        { name: "Germany", code: "DE", share: 0.21, convert: 1 },
        { name: "Belgium", code: "BE", share: 0.12, convert: 1.05 },
        { name: "United Kingdom", code: "GB", share: 0.1, convert: 0.8 },
        { name: "France", code: "FR", share: 0.092, convert: 0.9 },
        { name: "Denmark", code: "DK", share: 0.083, convert: 1.2 },
        { name: "Austria", code: "AT", share: 0.066, convert: 1 },
        { name: "Poland", code: "PL", share: 0.06, convert: 0.7 },
      ],
    },
  },
  {
    id: "help",
    name: "help.fernhouse.shop",
    ...series(8, 900, 0.3, [[360, 0.9]]),
    rows: {
      page: [
        { name: "/watering", share: 0.24, convert: 0.5 },
        { name: "/repotting", share: 0.19, convert: 0.6 },
        { name: "/yellow-leaves", share: 0.17, convert: 0.4 },
        { name: "/delivery", share: 0.15, convert: 1.4 },
        { name: "/returns", share: 0.13, convert: 0.8 },
        { name: "/contact", share: 0.12, convert: 1.1 },
      ],
      channel: [
        { name: "Search", share: 0.56, convert: 0.9 },
        { name: "Direct", share: 0.2, convert: 1.1 },
        { name: "Email", share: 0.14, convert: 1.4 },
        { name: "Social", share: 0.1, convert: 0.7 },
      ],
      region: [
        { name: "Netherlands", code: "NL", share: 0.33, convert: 1 },
        { name: "Germany", code: "DE", share: 0.25, convert: 1 },
        { name: "Belgium", code: "BE", share: 0.16, convert: 1 },
        { name: "United Kingdom", code: "GB", share: 0.14, convert: 0.9 },
        { name: "France", code: "FR", share: 0.12, convert: 0.9 },
      ],
    },
  },
];

export const RANGES: { id: string; label: string; short: string; days: number }[] = [
  { id: "7d", label: "Last 7 days", short: "7 days", days: 7 },
  { id: "28d", label: "Last 4 weeks", short: "4 weeks", days: 28 },
  { id: "90d", label: "Last quarter", short: "Quarter", days: 91 },
  { id: "ytd", label: "Year to date", short: "This year", days: 350 },
];

export const SAMPLE_VIEWS: SavedView[] = [
  { id: "sale", name: "Winter sale", range: "7d", filters: [{ dim: "page", value: "/sale" }] },
  { id: "email", name: "Email readers", range: "28d", filters: [{ dim: "channel", value: "Email" }] },
  { id: "repeat", name: "Benelux search", range: "90d", filters: [
    { dim: "channel", value: "Search" },
    { dim: "region", value: "Netherlands" },
    { dim: "region", value: "Belgium" },
  ] },
];
