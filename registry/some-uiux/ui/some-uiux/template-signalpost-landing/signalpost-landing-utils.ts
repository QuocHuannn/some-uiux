/** @registry part-of="template-signalpost-landing" */
/**
 * Pure helpers for the Crier landing (SignalpostLandingTemplate). No React. The domain a visitor types, the lineup's
 * totals, the launch intensity tiers, the wave price and the pixel edge drawn between sections.
 */

export interface Creator {
  id: string;
  name: string;
  handle: string;
  channel: "Social" | "Newsletter" | "Video";
  topic: string;
  /** Audience size, in thousands. */
  audience: number;
  /** How many of your buyers follow them, and who they are. */
  overlap: number;
  overlapRole: string;
  rate: number;
  avatar: string;
}

/** A typed website as a bare domain: no scheme, no www, no path. Empty or unparsable input gives `fallback`. */
export function cleanDomain(input: string, fallback: string): string {
  const d = input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#\s]/)[0];
  return d && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : fallback;
}

/** The lineup's count, spend and reach (in thousands) from the locked creator ids. */
export function lineupTotals(creators: readonly Creator[], locked: readonly string[]): { count: number; spend: number; reach: number } {
  let spend = 0;
  let reach = 0;
  let count = 0;
  for (const c of creators)
    if (locked.includes(c.id)) {
      count++;
      spend += c.rate;
      reach += c.audience;
    }
  return { count, spend, reach };
}

/** Whole dollars with thousands separators. */
export function usd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export interface Intensity {
  id: string;
  label: string;
  creators: number;
  multiplier: number;
  wave: string;
  credits: number;
  blurb: string;
}

export const INTENSITIES: Intensity[] = [
  { id: "spark", label: "Spark", creators: 4, multiplier: 1, wave: "1h wave", credits: 120, blurb: "4 creators post one quote each inside the hour." },
  { id: "launch", label: "Launch", creators: 10, multiplier: 2, wave: "2h wave", credits: 360, blurb: "10 creators coordinate quote + thread drops with lead capture." },
  { id: "surge", label: "Surge", creators: 18, multiplier: 3, wave: "6h wave", credits: 720, blurb: "18 creators across social and newsletters, staggered over the day." },
  { id: "takeover", label: "Takeover", creators: 32, multiplier: 5, wave: "5-day run", credits: 1600, blurb: "32 voices across every channel for five days, with a replay wave." },
];

/** Average escrow per creator slot on a single launch. */
export const SLOT_RATE = 165;
/** The monthly plan's flat coordination fee on top of the slots. */
export const MONTHLY_FEE = 190;
/** Average audience per creator, in thousands. */
export const AVG_REACH = 115;

/** The wave's price: one-time escrow, or the monthly budget with the coordination fee. */
export function wavePrice(voices: number, plan: "single" | "monthly"): number {
  return voices * SLOT_RATE + (plan === "monthly" ? MONTHLY_FEE : 0);
}

/** A small deterministic PRNG (mulberry32), so the pixel edges draw the same on the server and in the browser. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The cells of a pixel edge between two section colours: `cols` × `rows` squares, each "to" (the colour below) with a
 * chance that grows down the rows, else "mid" inside a band just above the crossover when asked for, else nothing (the
 * colour above shows). Each column gets its own jitter so the edge reads as a ragged skyline.
 */
export function pixelEdge(cols: number, rows: number, seed: number, mid = false): { x: number; y: number; kind: "to" | "mid" }[] {
  const rnd = seeded(seed);
  const cells: { x: number; y: number; kind: "to" | "mid" }[] = [];
  const jitter = Array.from({ length: cols }, () => (rnd() - 0.5) * 0.5);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const t = y / (rows - 1) + jitter[x]! + (rnd() - 0.5) * 0.35;
      const r = rnd();
      if (t > 0.55 && r < Math.min(1, (t - 0.45) * 1.8)) cells.push({ x, y, kind: "to" });
      else if (mid && t > 0.2 && r < 0.55 - Math.abs(t - 0.5)) cells.push({ x, y, kind: "mid" });
      else if (!mid && t > 0.15 && t <= 0.55 && r < (t - 0.15) * 0.5) cells.push({ x, y, kind: "to" });
    }
  return cells;
}
