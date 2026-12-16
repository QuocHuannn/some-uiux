/** @registry part-of="reasoning-tree" */
/** Pure beam search over a small thought tree (depth 3) for the reasoning tree illustration. */

export interface ReasoningThought {
  id?: string;
  /** What the node shows; a few words fit without truncation. */
  label: string;
  /** The whole sentence: the node's tooltip and its accessible name. */
  text?: string;
  /** Illustrative score from 0 to 0.99. Missing scores are seeded. */
  score?: number;
  children?: ReasoningThought[];
}

export interface ThoughtNode {
  id: string;
  label: string;
  text: string;
  score: number;
  depth: 1 | 2 | 3;
  parent: string | null;
  children: string[];
  /** Position among its siblings. */
  order: number;
}

export interface SearchStep {
  kind: "propose" | "score" | "prune" | "path" | "answer";
  depth: number;
}

export interface SearchPlan {
  nodes: Map<string, ThoughtNode>;
  /** Candidates proposed at each depth (index 0 is depth 1), in display order. */
  levels: string[][];
  /** Thoughts kept at each depth. */
  kept: string[][];
  answer: string | null;
  /** From the first depth to the answer. */
  path: string[];
  steps: SearchStep[];
}

/** mulberry32: a tiny repeatable generator, so one tree plus one seed gives one outcome. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function flattenThoughts(thoughts: ReasoningThought[], seed = 7): Map<string, ThoughtNode> {
  const rand = seeded(seed);
  const nodes = new Map<string, ThoughtNode>();
  const walk = (list: ReasoningThought[], depth: 1 | 2 | 3, parent: string | null, prefix: string): string[] =>
    list.map((t, order) => {
      const id = t.id ?? `${prefix}${order}`;
      const score = Math.min(0.99, Math.max(0, t.score ?? 0.3 + rand() * 0.65));
      const node: ThoughtNode = { id, label: t.label, text: t.text ?? t.label, score, depth, parent, children: [], order };
      nodes.set(id, node);
      if (depth < 3 && t.children?.length) node.children = walk(t.children, (depth + 1) as 2 | 3, id, `${id}.`);
      return id;
    });
  walk(thoughts, 1, null, "t");
  return nodes;
}

const best = (ids: string[], nodes: Map<string, ThoughtNode>, n: number) =>
  ids
    .map((id, i) => ({ id, i, s: nodes.get(id)!.score }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((x) => x.id);

/** Beam search: level by level, expand what survived, keep the `beam` highest-rated, and keep a single idea at the last level. */
export function beamSearch(thoughts: ReasoningThought[], beam: number, seed = 7): SearchPlan {
  const nodes = flattenThoughts(thoughts, seed);
  const width = Math.max(1, Math.min(3, Math.round(beam)));
  const levels: string[][] = [];
  const kept: string[][] = [];
  const steps: SearchStep[] = [];
  let frontier = [...nodes.values()].filter((n) => n.depth === 1).map((n) => n.id);
  for (let d = 1; d <= 3 && frontier.length; d++) {
    levels.push(frontier);
    const isLast = d === 3 || frontier.every((id) => nodes.get(id)!.children.length === 0);
    const survivors = best(frontier, nodes, isLast ? 1 : width);
    // Children follow their parents' display order, so edges between columns never cross. A survivor with no
    // children cannot expand; the search goes on from those that can.
    const next = frontier.filter((id) => survivors.includes(id)).flatMap((id) => nodes.get(id)!.children);
    kept.push(next.length || isLast ? survivors : best(frontier, nodes, 1));
    steps.push({ kind: "propose", depth: d }, { kind: "score", depth: d }, { kind: "prune", depth: d });
    if (isLast) break;
    frontier = next;
  }
  // The answer is the best thought kept at the deepest level reached.
  const lastKept = kept[kept.length - 1] ?? [];
  const answer = lastKept.length ? best(lastKept, nodes, 1)[0]! : null;
  if (kept.length) kept[kept.length - 1] = answer ? [answer] : [];
  const path: string[] = [];
  for (let id = answer; id; id = nodes.get(id)!.parent) path.unshift(id);
  if (answer) steps.push({ kind: "path", depth: path.length }, { kind: "answer", depth: path.length });
  return { nodes, levels, kept, answer, path, steps };
}
