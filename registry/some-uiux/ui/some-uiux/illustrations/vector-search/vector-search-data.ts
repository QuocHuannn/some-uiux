/** @registry part-of="vector-search" */

export type VectorStage = "embed" | "index" | "query" | "rank";
export type Vec3 = [number, number, number];

export interface VectorDoc {
  id: string;
  title: string;
  group: string;
  /** Point on the slab: x and z about -1 to 1 (a 2D projection of your vectors), y 0. */
  pos: Vec3;
  /** A short summary of the vector (-1 to 1) for the inspector's strip. */
  vec?: number[];
}

export interface VectorGroup {
  id: string;
  label: string;
}

export interface VectorHit {
  id: string;
  score: number;
}

export interface VectorQuery {
  text: string;
  pos?: Vec3;
  hits?: VectorHit[];
  vec?: number[];
}

const d = (id: string, title: string, group: string, x: number, z: number): VectorDoc => ({ id, title, group, pos: [x, 0, z] });

/** 24 pages of these docs, placed on the slab by topic. */
export const DEFAULT_DOCS: VectorDoc[] = [
  d("tool-call-card", "Tool Call Card", "agents", -0.49, -0.72),
  d("agent-plan", "Agent Plan", "agents", -0.37, -0.86),
  d("trace-waterfall", "Trace Waterfall", "agents", -0.25, -0.78),
  d("agent-handoff", "Agent Handoff", "agents", -0.14, -0.7),
  d("approval-prompt", "Approval Prompt", "agents", -0.55, -0.62),
  d("agent-lanes", "Agent Lanes", "agents", -0.08, -0.54),
  d("date-picker", "Date Picker", "forms", -0.8, 0.54),
  d("date-range-picker", "Date Range Picker", "forms", -0.74, 0.71),
  d("combobox", "Combobox", "forms", -0.54, 0.43),
  d("field", "Field", "forms", -0.44, 0.58),
  d("file-drop", "File Drop", "forms", -0.47, 0.83),
  d("checkbox", "Checkbox", "forms", -0.39, 0.83),
  d("aurora", "Aurora", "backgrounds", 0.49, -0.5),
  d("gradient-floor", "Gradient Floor", "backgrounds", 0.51, -0.28),
  d("dot-spotlight", "Dot Spotlight", "backgrounds", 0.77, -0.49),
  d("grid-pattern", "Grid Pattern", "backgrounds", 0.56, -0.07),
  d("rain-field", "Rain Field", "backgrounds", 0.83, -0.27),
  d("node-field", "Node Field", "backgrounds", 0.79, -0.16),
  d("hero-section", "Hero Section", "blocks", -0.06, 0.07),
  d("pricing-table", "Pricing Table", "blocks", -0.01, 0.26),
  d("bento-section", "Bento Section", "blocks", 0, 0.06),
  d("feature-grid", "Feature Grid", "blocks", 0.21, 0.41),
  d("blog-grid", "Blog Grid", "blocks", 0.37, 0.3),
  d("cta-section", "CTA Section", "blocks", 0.14, 0.33),
];

export const DEFAULT_GROUPS: VectorGroup[] = [
  { id: "agents", label: "Agents" },
  { id: "forms", label: "Forms" },
  { id: "backgrounds", label: "Backgrounds" },
  { id: "blocks", label: "Page blocks" },
];

/** Links between pages that sit in different topics, so the walk can cross the slab. */
export const DEFAULT_BRIDGES: [string, string][] = [
  ["field", "pricing-table"],
  ["blog-grid", "grid-pattern"],
  ["combobox", "date-range-picker"],
  ["aurora", "grid-pattern"],
  ["hero-section", "blog-grid"],
  ["agent-lanes", "trace-waterfall"],
];

export const DEFAULT_QUERIES: VectorQuery[] = [
  {
    text: "show tool calls while an agent runs",
    pos: [-0.32, 0, -0.68],
    hits: [
      { id: "tool-call-card", score: 0.73 },
      { id: "agent-plan", score: 0.67 },
      { id: "trace-waterfall", score: 0.66 },
      { id: "agent-handoff", score: 0.66 },
    ],
  },
  {
    text: "pick a date range for a report",
    pos: [-0.66, 0, 0.58],
    hits: [
      { id: "date-range-picker", score: 0.78 },
      { id: "date-picker", score: 0.74 },
      { id: "field", score: 0.62 },
      { id: "combobox", score: 0.58 },
    ],
  },
  {
    text: "an animated background for my hero",
    pos: [0.62, 0, -0.34],
    hits: [
      { id: "aurora", score: 0.71 },
      { id: "gradient-floor", score: 0.68 },
      { id: "dot-spotlight", score: 0.64 },
      { id: "grid-pattern", score: 0.61 },
    ],
  },
];

/* ── Small pure helpers ── */

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** A deterministic 32-number summary of a "vector" for a label, for demos without real embeddings. */
export function summaryVec(seed: string, n = 32): number[] {
  let a = hash(seed);
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, () => {
    const v = (rnd() * 2 - 1) * (rnd() < 0.4 ? 1 : 0.3);
    return Math.round(v * 100) / 100;
  });
}

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The default links: each page to its 2 nearest (and a third when it is close), plus the given bridges. Deduplicated, in drawing order. */
export function buildEdges(docs: VectorDoc[], bridges: [string, string][] = DEFAULT_BRIDGES): [number, number][] {
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  const add = (a: number, b: number) => {
    if (a === b) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([a, b]);
  };
  docs.forEach((doc, i) => {
    docs
      .map((o, j) => [j, dist(doc.pos, o.pos)] as const)
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, 3)
      .forEach(([j, dj], n) => {
        if (n < 2 || dj <= 0.285) add(i, j);
      });
  });
  for (const [a, b] of bridges) {
    const i = docs.findIndex((x) => x.id === a);
    const j = docs.findIndex((x) => x.id === b);
    if (i >= 0 && j >= 0) add(i, j);
  }
  return edges;
}

/** Hits for a query: its own, or the `k` nearest pages on the slab with a similarity made from the distance. */
export function queryHits(docs: VectorDoc[], q: VectorQuery, k: number): VectorHit[] {
  if (q.hits && q.hits.length > 0) return q.hits.slice(0, k);
  const pos: Vec3 = q.pos ?? [0, 0, 0];
  return docs
    .map((doc) => ({ id: doc.id, score: Math.max(0, Math.min(0.99, 0.92 - dist(doc.pos, pos) * 0.5)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((h) => ({ ...h, score: Math.round(h.score * 100) / 100 }));
}

/**
 * A greedy walk over the links: start at the page farthest from the query and keep stepping to the
 * neighbour that is closest to it, until no neighbour is closer. Returns doc indexes in walk order.
 */
export function greedyWalk(docs: VectorDoc[], edges: [number, number][], at: Vec3): number[] {
  if (docs.length === 0) return [];
  const near = docs.map(() => [] as number[]);
  for (const [a, b] of edges) {
    near[a]?.push(b);
    near[b]?.push(a);
  }
  let cur = 0;
  docs.forEach((doc, i) => {
    if (dist(doc.pos, at) > dist(docs[cur]!.pos, at)) cur = i;
  });
  const path = [cur];
  for (let guard = 0; guard < docs.length; guard++) {
    let best = -1;
    let bestD = dist(docs[cur]!.pos, at);
    for (const n of near[cur] ?? []) {
      const dn = dist(docs[n]!.pos, at);
      if (dn < bestD) {
        bestD = dn;
        best = n;
      }
    }
    if (best < 0) break;
    path.push(best);
    cur = best;
  }
  return path;
}

/** Sample vector summary of the demo query ("show tool calls while an agent runs"). */
export const DEMO_QUERY = "show tool calls while an agent runs";
export const DEMO_QUERY_VEC = [0.03, 0.22, 0.28, -0.39, 0.22, -0.17, -0.39, 0.22, 0.39, 0.03, 0.94, 0.03, 0.03, 0.11, -1, 0.03, 0.03, -0.33, -0.78, 0.11, 0.22, -0.39, -0.39, 0.39, 0.03, -0.11, -0.11, 0.22, 0.89, 0.28, -0.39, 0.28];
