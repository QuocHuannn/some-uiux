/** Demo data and the demo feed for the Agent Activity Globe: ten cloud regions, totals per range, and a simulated stream of runs. */

export interface GlobeRegion {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Live runs. Above 0 the point pulses and shows in the list. */
  live?: number;
}

export type GlobeEventKind = "run" | "tool" | "handoff";

export interface GlobeEvent {
  id: string;
  /** Region ids. */
  from: string;
  to: string;
  kind?: GlobeEventKind;
  /** Overrides the colour of the kind. */
  color?: string;
  agent?: string;
  /** What happened, after the agent's name: "handed off to Coder", "web search". */
  what?: string;
}

export interface Totals {
  runs: number;
  spend: number;
  tokens: number;
}
/** Totals for a region; `prev` is the prior period, for the "vs prior" change. */
export interface RegionStats extends Totals {
  prev?: Totals;
}
export type GlobeStats = Record<string, Record<string, RegionStats>>;

export interface GlobeRange {
  id: string;
  label: string;
}

export const KIND_COLOR: Record<GlobeEventKind, string> = {
  run: "rgb(99, 102, 241)",
  tool: "rgb(14, 165, 233)",
  handoff: "rgb(139, 92, 246)",
};

export const DEMO_RANGES: GlobeRange[] = [
  { id: "1h", label: "1h" },
  { id: "24h", label: "24h" },
  { id: "7d", label: "7d" },
];

export const DEMO_REGIONS: GlobeRegion[] = [
  { id: "us-east", name: "US East", lat: 38.9, lon: -77.4, live: 1 },
  { id: "us-west", name: "US West", lat: 45.6, lon: -121.2, live: 2 },
  { id: "sa-east", name: "São Paulo", lat: -23.5, lon: -46.6, live: 1 },
  { id: "eu-west", name: "Dublin", lat: 53.3, lon: -6.3 },
  { id: "eu-central", name: "Frankfurt", lat: 50.1, lon: 8.7, live: 4 },
  { id: "me", name: "Dubai", lat: 25.2, lon: 55.3 },
  { id: "in", name: "Mumbai", lat: 19.1, lon: 72.9, live: 4 },
  { id: "sg", name: "Singapore", lat: 1.35, lon: 103.8, live: 1 },
  { id: "jp", name: "Tokyo", lat: 35.7, lon: 139.7 },
  { id: "au", name: "Sydney", lat: -33.9, lon: 151.2, live: 2 },
];

/** One hour, per region: runs, spend ($) and tokens. */
const HOUR: Record<string, Totals> = {
  me: { runs: 195, spend: 12.88, tokens: 1_810_000 },
  jp: { runs: 190, spend: 14.92, tokens: 1_300_000 },
  in: { runs: 185, spend: 13.45, tokens: 1_250_000 },
  sg: { runs: 170, spend: 15.21, tokens: 1_400_000 },
  "us-east": { runs: 167, spend: 17.3, tokens: 1_750_000 },
  "eu-west": { runs: 163, spend: 12.35, tokens: 1_120_000 },
  "eu-central": { runs: 158, spend: 14.18, tokens: 1_200_000 },
  au: { runs: 130, spend: 11.64, tokens: 980_000 },
  "us-west": { runs: 112, spend: 12.52, tokens: 1_050_000 },
  "sa-east": { runs: 87, spend: 8.77, tokens: 840_000 },
};
/** How much bigger a range is than one hour. */
const SCALE: Record<string, number> = { "1h": 1, "24h": 21.02, "7d": 138.1 };
/** The prior period relative to now: Dubai grew its runs and shrank its spend a little; the rest slipped. */
const PRIOR_OTHERS: Totals = { runs: 1.0734, spend: 1.0433, tokens: 1.0573 };
const PRIOR_DUBAI: Totals = { runs: 1 / 1.032, spend: 1 / 0.996, tokens: 1 / 0.839 };

function buildStats(): GlobeStats {
  const out: GlobeStats = {};
  for (const [range, k] of Object.entries(SCALE)) {
    const rows: Record<string, RegionStats> = {};
    for (const [id, t] of Object.entries(HOUR)) {
      const runs = Math.round(t.runs * k);
      const spend = Math.round(t.spend * k * 100) / 100;
      const tokens = Math.round(t.tokens * k);
      const f = id === "me" ? PRIOR_DUBAI : PRIOR_OTHERS;
      rows[id] = { runs, spend, tokens, prev: { runs: Math.round(runs * f.runs), spend: spend * f.spend, tokens: tokens * f.tokens } };
    }
    out[range] = rows;
  }
  return out;
}
export const DEMO_STATS: GlobeStats = buildStats();

export const AGENTS = ["Researcher", "Coder", "Writer", "Planner", "Reviewer", "Support"];
const TOOLS = ["web search", "file store", "database", "chat", "browser", "code sandbox", "issue tracker"];

/** The feed the page opens with, oldest first. */
export const DEMO_SEED: GlobeEvent[] = [
  { id: "s5", from: "sg", to: "me", kind: "handoff", agent: "Coder", what: "handed off to Reviewer" },
  { id: "s4", from: "au", to: "jp", kind: "handoff", agent: "Planner", what: "handed off to Researcher" },
  { id: "s3", from: "sg", to: "in", kind: "tool", agent: "Researcher", what: "web search" },
  { id: "s2", from: "au", to: "us-east", kind: "handoff", agent: "Writer", what: "handed off to Planner" },
  { id: "s1", from: "us-east", to: "us-west", kind: "handoff", agent: "Researcher", what: "handed off to Coder" },
];

/** The initial live runs: region id and seconds left. */
export const DEMO_LIVE: [string, number][] = [
  ["in", 14], ["in", 9], ["in", 6], ["in", 12],
  ["eu-central", 11], ["eu-central", 7], ["eu-central", 15], ["eu-central", 5],
  ["sg", 10], ["us-east", 13], ["us-west", 8], ["us-west", 16], ["sa-east", 6], ["au", 12], ["au", 9],
];

export function pick<T>(list: readonly T[], r: number): T {
  return list[Math.floor(r * list.length) % list.length];
}

/** A new random event between two different regions. */
export function randomEvent(id: string, regions: GlobeRegion[], rand: () => number): GlobeEvent {
  const from = pick(regions, rand());
  let to = pick(regions, rand());
  if (to.id === from.id) to = regions[(regions.indexOf(from) + 1 + Math.floor(rand() * (regions.length - 1))) % regions.length];
  const agent = pick(AGENTS, rand());
  const roll = rand();
  if (roll < 0.34) return { id, from: from.id, to: to.id, kind: "run", agent, what: "started a run" };
  if (roll < 0.68) return { id, from: from.id, to: to.id, kind: "tool", agent, what: pick(TOOLS, rand()) };
  const other = pick(AGENTS.filter((a) => a !== agent), rand());
  return { id, from: from.id, to: to.id, kind: "handoff", agent, what: `handed off to ${other}` };
}

/** A small seeded random so every page load plays the same. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
