/* The map as plain data: finding, changing and moving ideas, where each one goes, and indented text in and out. No React. */

export type MindSide = "left" | "right";

export interface MindNode {
  id: string;
  text: string;
  children?: readonly MindNode[];
  /** Its branch is closed. */
  folded?: boolean;
  /** Which side of the middle a main branch is on. Only read on the ideas right under the middle one. */
  side?: MindSide;
}

export interface MindEntry {
  node: MindNode;
  parent: string | null;
  depth: number;
  /** Place among its siblings, from 0. */
  at: number;
  side: MindSide;
  /** The main branch it belongs to, counted from 0; -1 for the middle. */
  branch: number;
  /** Every idea under it. */
  below: number;
}

const kidsOf = (n: MindNode): readonly MindNode[] => n.children ?? [];
const leaves = (n: MindNode): number => (n.folded || !kidsOf(n).length ? 1 : kidsOf(n).reduce((s, c) => s + leaves(c), 0));

/**
 * The side of every main branch. The ones that say so keep it; the others are shared out so both sides are about as
 * tall, the first ones on the right.
 */
export function sidesOf(root: MindNode, both: boolean): MindSide[] {
  const kids = kidsOf(root);
  if (!both) return kids.map(() => "right");
  const total = kids.reduce((s, c) => s + leaves(c), 0);
  let sum = 0;
  return kids.map((c) => {
    const before = sum;
    sum += leaves(c);
    return c.side ?? (before + leaves(c) / 2 <= total / 2 || kids.length === 1 ? "right" : "left");
  });
}

/** Writes the sides down, so adding an idea never sends another branch to the other side. */
export function pinSides(root: MindNode, both: boolean): MindNode {
  if (!both || kidsOf(root).every((c) => c.side)) return root;
  const sides = sidesOf(root, both);
  return { ...root, children: kidsOf(root).map((c, i) => (c.side ? c : { ...c, side: sides[i] })) };
}

/** Every idea by id, in reading order. */
export function indexMind(root: MindNode, both: boolean): Map<string, MindEntry> {
  const out = new Map<string, MindEntry>();
  const sides = sidesOf(root, both);
  const walk = (node: MindNode, parent: string | null, depth: number, at: number, side: MindSide, branch: number): number => {
    const entry: MindEntry = { node, parent, depth, at, side, branch, below: 0 };
    out.set(node.id, entry);
    kidsOf(node).forEach((c, i) => {
      entry.below += 1 + walk(c, node.id, depth + 1, i, depth === 0 ? sides[i]! : side, depth === 0 ? i : branch);
    });
    return entry.below;
  };
  walk(root, null, 0, 0, "right", -1);
  return out;
}

/** The ideas above one, nearest first. */
export function above(index: ReadonlyMap<string, MindEntry>, id: string): string[] {
  const out: string[] = [];
  for (let p = index.get(id)?.parent ?? null; p; p = index.get(p)?.parent ?? null) out.push(p);
  return out;
}

/** Ids on screen, in reading order. */
export function visibleMind(root: MindNode): string[] {
  const out: string[] = [];
  const walk = (n: MindNode) => {
    out.push(n.id);
    if (!n.folded) kidsOf(n).forEach(walk);
  };
  walk(root);
  return out;
}

/** The first free "n1", "n2"… */
export function freshIds(taken: ReadonlySet<string> | ReadonlyMap<string, unknown>): () => string {
  let n = taken.size;
  const given = new Set<string>();
  return () => {
    do n++;
    while (taken.has(`n${n}`) || given.has(`n${n}`));
    given.add(`n${n}`);
    return `n${n}`;
  };
}

/* ── Changes. Each gives a new tree and leaves the untouched branches as they were. ── */

export function updateNode(root: MindNode, id: string, change: (n: MindNode) => MindNode): MindNode {
  if (root.id === id) return change(root);
  let hit = false;
  const children = kidsOf(root).map((c) => {
    if (hit) return c;
    const next = updateNode(c, id, change);
    if (next !== c) hit = true;
    return next;
  });
  return hit ? { ...root, children } : root;
}

export function removeNode(root: MindNode, id: string): MindNode {
  const kids = kidsOf(root);
  if (kids.some((c) => c.id === id)) return { ...root, children: kids.filter((c) => c.id !== id) };
  let hit = false;
  const children = kids.map((c) => {
    if (hit) return c;
    const next = removeNode(c, id);
    if (next !== c) hit = true;
    return next;
  });
  return hit ? { ...root, children } : root;
}

/** Puts ideas under `parent` at `at` (the end when left out), and opens it. */
export function insertNodes(root: MindNode, parent: string, nodes: readonly MindNode[], at?: number): MindNode {
  return updateNode(root, parent, (p) => {
    const kids = [...kidsOf(p)];
    kids.splice(at ?? kids.length, 0, ...nodes);
    return { ...p, folded: undefined, children: kids };
  });
}

export const findNode = (root: MindNode, id: string): MindNode | undefined => {
  if (root.id === id) return root;
  for (const c of kidsOf(root)) {
    const hit = findNode(c, id);
    if (hit) return hit;
  }
  return undefined;
};

export interface MindDrop {
  parent: string;
  /** Place among the parent's ideas as they are now, the moved one included. */
  at: number;
  side?: MindSide;
}

/** Moves an idea with everything under it. The same tree comes back when that would change nothing, or put it inside itself. */
export function moveNode(root: MindNode, id: string, to: MindDrop): MindNode {
  const node = findNode(root, id);
  if (!node || id === root.id || findNode(node, to.parent)) return root;
  const target = findNode(root, to.parent);
  if (!target) return root;
  const was = kidsOf(target).findIndex((c) => c.id === id);
  const at = was >= 0 && was < to.at ? to.at - 1 : to.at;
  const side = to.parent === root.id ? (to.side ?? node.side) : undefined;
  if (was === at && side === node.side) return root;
  return insertNodes(removeNode(root, id), to.parent, [{ ...node, side }], at);
}

/** Takes the open and closed branches from `now`, so undoing an edit does not fold what the reader has opened since. */
export function keepFolds(tree: MindNode, now: ReadonlyMap<string, MindEntry>): MindNode {
  const walk = (n: MindNode): MindNode => {
    const e = now.get(n.id);
    return { ...n, folded: e ? e.node.folded : n.folded, children: n.children?.map(walk) };
  };
  return walk(tree);
}

/* ── Where everything goes ── */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface MindEdge {
  from: string;
  to: string;
  side: MindSide;
  branch: number;
  depth: number;
}

const GAP_X = [56, 40, 32];
const GAP_Y = [22, 12, 8];
export const FALLBACK = { w: 120, h: 34 };

/** The middle idea is centred on 0, 0. Every idea sits level with the middle of what is under it. */
export function layoutMind(root: MindNode, sizes: ReadonlyMap<string, { w: number; h: number }>, both: boolean): { boxes: Map<string, Box>; edges: MindEdge[] } {
  const boxes = new Map<string, Box>();
  const edges: MindEdge[] = [];
  const size = (id: string) => sizes.get(id) ?? FALLBACK;
  const open = (n: MindNode) => (n.folded ? [] : kidsOf(n));
  const tall = new Map<string, number>();
  const gapY = (depth: number) => GAP_Y[Math.min(depth, GAP_Y.length - 1)]!;
  const measure = (n: MindNode, depth: number): number => {
    const kids = open(n);
    const inner = kids.reduce((s, c) => s + measure(c, depth + 1), 0) + gapY(depth) * Math.max(0, kids.length - 1);
    const h = Math.max(size(n.id).h, inner);
    tall.set(n.id, h);
    return h;
  };
  const column = (parent: MindNode, kids: readonly MindNode[], side: MindSide, depth: number, branch: (i: number) => number) => {
    const p = boxes.get(parent.id)!;
    let y = p.y + p.h / 2 - (kids.reduce((s, c) => s + tall.get(c.id)!, 0) + gapY(depth) * Math.max(0, kids.length - 1)) / 2;
    const gap = GAP_X[Math.min(depth, GAP_X.length - 1)]!;
    kids.forEach((c, i) => {
      const { w, h } = size(c.id);
      const room = tall.get(c.id)!;
      boxes.set(c.id, { x: side === "right" ? p.x + p.w + gap : p.x - gap - w, y: y + (room - h) / 2, w, h });
      edges.push({ from: parent.id, to: c.id, side, branch: branch(i), depth });
      column(c, open(c), side, depth + 1, () => branch(i));
      y += room + gapY(depth);
    });
  };
  const { w, h } = size(root.id);
  boxes.set(root.id, { x: -w / 2, y: -h / 2, w, h });
  open(root).forEach((c) => measure(c, 1));
  const sides = sidesOf(root, both);
  for (const side of ["right", "left"] as const) {
    const at = kidsOf(root).map((_, i) => i).filter((i) => sides[i] === side);
    if (!root.folded) column(root, at.map((i) => kidsOf(root)[i]!), side, 0, (i) => at[i]!);
  }
  return { boxes, edges };
}

/** From the edge of an idea to the near edge of the next one. Always one curve, so a line can turn into another. */
export function mindPath(a: Box, b: Box, side: MindSide, fromMiddle: boolean): string {
  const right = side === "right";
  // The first lines start inside the middle idea, so they fan out of it and not from one point on its edge.
  const x1 = fromMiddle ? a.x + a.w / 2 : right ? a.x + a.w : a.x;
  const y1 = a.y + a.h / 2;
  const x2 = right ? b.x : b.x + b.w;
  const y2 = b.y + b.h / 2;
  const pull = fromMiddle ? 0.7 : 0.55;
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M ${r(x1)} ${r(y1)} C ${r(x1 + (x2 - x1) * pull)} ${r(y1)} ${r(x2 - (x2 - x1) * pull)} ${r(y2)} ${r(x2)} ${r(y2)}`;
}

/** The idea an arrow key leads to. */
export function neighbour(index: ReadonlyMap<string, MindEntry>, boxes: ReadonlyMap<string, Box>, id: string, key: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"): string | null {
  const e = index.get(id);
  const box = boxes.get(id);
  if (!e || !box) return null;
  const mid = (b: Box) => b.y + b.h / 2;
  const nearest = (ids: string[]) => ids.reduce<string | null>((best, x) => (best === null || Math.abs(mid(boxes.get(x)!) - mid(box)) < Math.abs(mid(boxes.get(best)!) - mid(box)) - 0.5 ? x : best), null);
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const to: MindSide = key === "ArrowLeft" ? "left" : "right";
    if (e.depth > 0 && e.side !== to) return e.parent;
    return nearest(kidsOf(e.node).map((c) => c.id).filter((c) => boxes.has(c) && index.get(c)!.side === to));
  }
  if (e.depth === 0) return null;
  // Up and down stay in the column, across branches.
  const column = [...boxes.keys()].filter((x) => index.get(x)!.depth === e.depth && index.get(x)!.side === e.side).sort((a, b) => mid(boxes.get(a)!) - mid(boxes.get(b)!));
  return column[column.indexOf(id) + (key === "ArrowUp" ? -1 : 1)] ?? null;
}

/** Where an idea dropped at (x, y) would go: on another idea it goes under it, by its top or bottom edge it goes beside it. */
export function dropAt(index: ReadonlyMap<string, MindEntry>, boxes: ReadonlyMap<string, Box>, moving: string, x: number, y: number): (MindDrop & { over: string; where: "in" | "before" | "after" }) | null {
  let over: string | null = null;
  let best = Infinity;
  for (const [id, b] of boxes) {
    if (id === moving || above(index, id).includes(moving)) continue;
    const dx = Math.max(b.x - x, 0, x - b.x - b.w);
    const dy = Math.max(b.y - y, 0, y - b.y - b.h);
    // Beside an idea still counts, a little further out on the side where its own ideas are.
    const d = Math.hypot(dx, dy * 1.6);
    if (d < best && dx <= 44 && dy <= 14) {
      best = d;
      over = id;
    }
  }
  if (!over) return null;
  const e = index.get(over)!;
  const b = boxes.get(over)!;
  const part = (y - b.y) / b.h;
  if (e.depth > 0 && (part < 0.25 || part > 0.75)) {
    const after = part > 0.75;
    return { over, where: after ? "after" : "before", parent: e.parent!, at: e.at + (after ? 1 : 0), side: e.depth === 1 ? e.side : undefined };
  }
  return { over, where: "in", parent: over, at: kidsOf(e.node).length, side: e.depth === 0 ? (x < b.x + b.w / 2 ? "left" : "right") : undefined };
}

/* ── Indented text ── */

/** One idea per line, two spaces a level. An idea without text is a lone dash. */
export function toOutline(node: MindNode, depth = 0): string {
  const line = "  ".repeat(depth) + (node.text.replace(/\s+/g, " ").trim() || "-");
  return [line, ...kidsOf(node).map((c) => toOutline(c, depth + 1))].join("\n");
}

const BULLET = /^(?:[-*+•‣◦–]|\d{1,3}[.)])\s+/;

/**
 * Reads indented text: tabs or spaces, any step, with or without bullets or numbers. A line that is indented further
 * than the one before it goes under it.
 */
export function fromOutline(text: string, id: () => string): MindNode[] {
  const lines = text
    .split(/\r\n|\r|\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const lead = /^[\t \u00a0]*/.exec(l)![0];
      return { by: [...lead].reduce((n, c) => n + (c === "\t" ? 4 : 1), 0), text: l.trim().replace(/\s+/g, " ") };
    });
  // Bullets are taken off when the text is written with them, not when one idea happens to start with a dash.
  const marked = lines.filter((l) => BULLET.test(l.text)).length;
  const bullets = marked > 0 && marked >= lines.length - 1 && (marked > 1 || lines.length === 1);
  interface Draft {
    id: string;
    text: string;
    children: Draft[];
  }
  const tops: Draft[] = [];
  const stack: { by: number; node: Draft }[] = [];
  for (const l of lines) {
    const node: Draft = { id: id(), text: l.text === "-" ? "" : bullets ? l.text.replace(BULLET, "") : l.text, children: [] };
    while (stack.length && stack[stack.length - 1]!.by >= l.by) stack.pop();
    const parent = stack[stack.length - 1]?.node;
    (parent ? parent.children : tops).push(node);
    stack.push({ by: l.by, node });
  }
  const plain = (d: Draft): MindNode => (d.children.length ? { id: d.id, text: d.text, children: d.children.map(plain) } : { id: d.id, text: d.text });
  return tops.map(plain);
}
