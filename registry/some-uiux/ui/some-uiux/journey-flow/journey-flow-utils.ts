/** Pure helpers for Journey Flow: node totals, the stage layout, ribbon paths and the paths through a step. No React. */

export interface JourneyStage {
  id: string;
  /** Under the column: "Visit", "Account". */
  label: string;
}

export interface JourneyNode {
  id: string;
  label: string;
  /** The stage (column) the step sits in. Steps keep the order they are given within a stage. */
  stage: string;
  /** step: a normal step. drop: people left here. goal: the outcome you want. Default "step". */
  kind?: "step" | "drop" | "goal";
}

export interface JourneyLink {
  source: string;
  target: string;
  /** People who went from source to target, by segment id. */
  values: Record<string, number>;
}

export interface JourneySegment {
  id: string;
  label: string;
}

export type LinkValues = number[];

export interface NodeBox {
  id: string;
  x: number;
  y: number;
  h: number;
  value: number;
}

export interface Ribbon {
  index: number;
  d: string;
  /** Middle of the ribbon, for a tooltip. */
  mid: { x: number; y: number };
}

/** Each link's value for one segment, in link order. Negative or missing values count as 0. */
export const valuesFor = (links: JourneyLink[], segment: string): LinkValues => links.map((l) => Math.max(0, l.values[segment] ?? 0));

/** A step's size: the larger of what flows in and what flows out. */
export function nodeTotals(nodes: JourneyNode[], links: JourneyLink[], v: LinkValues): Map<string, number> {
  const inn = new Map<string, number>();
  const out = new Map<string, number>();
  links.forEach((l, i) => {
    out.set(l.source, (out.get(l.source) ?? 0) + v[i]!);
    inn.set(l.target, (inn.get(l.target) ?? 0) + v[i]!);
  });
  return new Map(nodes.map((n) => [n.id, Math.max(inn.get(n.id) ?? 0, out.get(n.id) ?? 0)]));
}

/**
 * Columns per stage, steps stacked from the top with room for a two-line label above each, on one scale for every
 * column (the fullest column fills the height). Ribbons leave a step ordered by where they arrive and arrive ordered by
 * where they left, so they cross as little as the order allows.
 */
export function layout(stages: JourneyStage[], nodes: JourneyNode[], links: JourneyLink[], v: LinkValues, width: number, height: number, { nodeW, labelH, gap }: { nodeW: number; labelH: number; gap: number }): { boxes: Map<string, NodeBox>; ribbons: Ribbon[] } {
  const totals = nodeTotals(nodes, links, v);
  const cols = stages.map((s) => nodes.filter((n) => n.stage === s.id));
  const step = stages.length > 1 ? (width - nodeW) / (stages.length - 1) : 0;
  let k = Infinity;
  for (const col of cols) {
    const sum = col.reduce((s, n) => s + (totals.get(n.id) ?? 0), 0);
    if (sum > 0) k = Math.min(k, (height - col.length * labelH - Math.max(0, col.length - 1) * gap) / sum);
  }
  if (!Number.isFinite(k) || k < 0) k = 0;
  const boxes = new Map<string, NodeBox>();
  cols.forEach((col, c) => {
    let y = 0;
    for (const n of col) {
      const value = totals.get(n.id) ?? 0;
      const h = Math.max(value > 0 ? 2 : 0, value * k);
      boxes.set(n.id, { id: n.id, x: c * step, y: y + labelH, h, value });
      y += labelH + h + gap;
    }
  });
  const order = new Map(nodes.map((n, i) => [n.id, i]));
  const out = new Map<string, number>();
  const inn = new Map<string, number>();
  const idx = links.map((_, i) => i);
  // Outgoing offsets: by target order. Incoming offsets: by source order.
  const outOrder = [...idx].sort((a, b) => (order.get(links[a]!.target) ?? 0) - (order.get(links[b]!.target) ?? 0));
  const inOrder = [...idx].sort((a, b) => (order.get(links[a]!.source) ?? 0) - (order.get(links[b]!.source) ?? 0));
  const sy = new Map<number, number>();
  const ty = new Map<number, number>();
  for (const i of outOrder) {
    const l = links[i]!;
    const b = boxes.get(l.source);
    if (!b) continue;
    const o = out.get(l.source) ?? 0;
    sy.set(i, b.y + o);
    out.set(l.source, o + v[i]! * k);
  }
  for (const i of inOrder) {
    const l = links[i]!;
    const b = boxes.get(l.target);
    if (!b) continue;
    const o = inn.get(l.target) ?? 0;
    ty.set(i, b.y + o);
    inn.set(l.target, o + v[i]! * k);
  }
  const ribbons: Ribbon[] = [];
  links.forEach((l, i) => {
    const s = boxes.get(l.source);
    const t = boxes.get(l.target);
    if (!s || !t || v[i]! <= 0) return;
    const w = Math.max(0.75, v[i]! * k);
    const x0 = s.x + nodeW;
    const x1 = t.x;
    const y0 = sy.get(i)!;
    const y1 = ty.get(i)!;
    const mx = (x0 + x1) / 2;
    const f = (n: number) => n.toFixed(1);
    ribbons.push({
      index: i,
      d: `M${f(x0)},${f(y0)}C${f(mx)},${f(y0)} ${f(mx)},${f(y1)} ${f(x1)},${f(y1)}L${f(x1)},${f(y1 + w)}C${f(mx)},${f(y1 + w)} ${f(mx)},${f(y0 + w)} ${f(x0)},${f(y0 + w)}Z`,
      mid: { x: mx, y: (y0 + y1) / 2 + w / 2 },
    });
  });
  return { boxes, ribbons };
}

/** Links on any path through `id`: everything upstream of it and everything downstream. */
export function pathsThrough(id: string, links: JourneyLink[], v: LinkValues): Set<number> {
  const hit = new Set<number>();
  const walk = (from: string, dir: "up" | "down") => {
    links.forEach((l, i) => {
      if (hit.has(i) || v[i]! <= 0) return;
      if (dir === "down" && l.source === from) {
        hit.add(i);
        walk(l.target, "down");
      } else if (dir === "up" && l.target === from) {
        hit.add(i);
        walk(l.source, "up");
      }
    });
  };
  walk(id, "up");
  walk(id, "down");
  return hit;
}

export const count = (n: number) => Math.round(n).toLocaleString("en-US");
export const share = (part: number, whole: number, digits = 1) => `${whole > 0 ? ((part / whole) * 100).toFixed(digits) : "0.0"}%`;
