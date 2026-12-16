/** @registry part-of="sunburst" */
/** Pure helpers for Sunburst: flatten and partition the tree into angles, place every arc around a focus, and draw ring sectors. No React. */

export interface SunburstNode {
  /** Stable and unique in the tree: an arc keeps it across zooms and data changes. */
  id: string;
  label: string;
  /** Leaf size. Branches add up their children. */
  value?: number;
  children?: SunburstNode[];
}

export interface FlatArc {
  id: string;
  label: string;
  value: number;
  depth: number;
  parent: string | null;
  children: string[];
  /** Index of its top-level branch (a child of the root), -1 for the root. */
  branch: number;
  /** Its position among its siblings (0 for the root). */
  index: number;
  /** Angles in the whole tree, 0 to 2π clockwise from the top. */
  a0: number;
  a1: number;
  /** Labels from the first level down to this node. */
  path: string[];
  /** Deepest level under it, counted from the root. */
  bottom: number;
}

/** Where an arc is drawn: angles (radians, clockwise from 12 o'clock), inner and outer radius, and opacity. */
export interface ArcBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  o: number;
}

const TAU = Math.PI * 2;

/** Values summed bottom up, then angles top down in the order given. Nodes with no value keep a zero-width span. */
export function partition(root: SunburstNode): Map<string, FlatArc> {
  const flat = new Map<string, FlatArc>();
  const sum = (node: SunburstNode, depth: number, parent: string | null, branch: number, path: string[], index: number): { value: number; bottom: number } => {
    const kids = node.children ?? [];
    let value = 0;
    let bottom = depth;
    kids.forEach((kid, i) => {
      const r = sum(kid, depth + 1, node.id, depth === 0 ? i : branch, depth === 0 ? [kid.label] : [...path, kid.label], i);
      value += r.value;
      bottom = Math.max(bottom, r.bottom);
    });
    if (!kids.length) value = Number.isFinite(node.value) ? Math.max(0, node.value!) : 0;
    flat.set(node.id, { id: node.id, label: node.label, value, depth, parent, children: kids.map((k) => k.id), branch, index, a0: 0, a1: 0, path: depth === 0 ? [node.label] : path, bottom });
    return { value, bottom };
  };
  sum(root, 0, null, -1, [], 0);
  const place = (id: string, a0: number, a1: number) => {
    const n = flat.get(id)!;
    n.a0 = a0;
    n.a1 = a1;
    let at = a0;
    for (const kid of n.children) {
      const k = flat.get(kid)!;
      const w = n.value ? ((a1 - a0) * k.value) / n.value : 0;
      place(kid, at, at + w);
      at += w;
    }
  };
  place(root.id, 0, TAU);
  return flat;
}

/**
 * Every arc's place with `focus` in the centre: its span stretched to the full turn (arcs outside it collapse to an
 * edge), the levels under it sharing the ring between `inner` and `outer` (at most `depth` of them), ancestors folded
 * into the hole and deeper levels pushed past the rim, both invisible.
 */
export function arcsFor(flat: Map<string, FlatArc>, focusId: string, depth: number, inner: number, outer: number): { boxes: Map<string, ArcBox>; levels: number } {
  const f = flat.get(focusId)!;
  const levels = Math.max(1, Math.min(depth, f.bottom - f.depth));
  const ring = (outer - inner) / levels;
  const span = f.a1 - f.a0 || 1;
  const boxes = new Map<string, ArcBox>();
  for (const n of flat.values()) {
    const x0 = Math.min(1, Math.max(0, (n.a0 - f.a0) / span)) * TAU;
    const x1 = Math.min(1, Math.max(0, (n.a1 - f.a0) / span)) * TAU;
    const k = n.depth - f.depth;
    if (k <= 0) boxes.set(n.id, { x0, x1, y0: inner, y1: inner, o: 0 });
    else if (k > levels) boxes.set(n.id, { x0, x1, y0: outer, y1: outer, o: 0 });
    else boxes.set(n.id, { x0, x1, y0: inner + (k - 1) * ring, y1: inner + k * ring, o: x1 - x0 > 1e-6 ? 1 : 0 });
  }
  return { boxes, levels };
}

const pt = (cx: number, cy: number, r: number, a: number) => `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;

/** A ring sector between two radii and two angles (clockwise from the top). A full turn is drawn as two halves. */
export function sectorPath(cx: number, cy: number, b: ArcBox): string {
  const { y0, y1 } = b;
  let { x0, x1 } = b;
  if (x1 - x0 >= TAU - 1e-6) {
    x0 = 0;
    x1 = TAU - 1e-4;
  }
  const large = x1 - x0 > Math.PI ? 1 : 0;
  const outer = `M${pt(cx, cy, y1, x0)}A${y1.toFixed(2)},${y1.toFixed(2)} 0 ${large} 1 ${pt(cx, cy, y1, x1)}`;
  if (y0 < 0.5) return `${outer}L${cx.toFixed(2)},${cy.toFixed(2)}Z`;
  return `${outer}L${pt(cx, cy, y0, x1)}A${y0.toFixed(2)},${y0.toFixed(2)} 0 ${large} 0 ${pt(cx, cy, y0, x0)}Z`;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixBox = (a: ArcBox, b: ArcBox, t: number): ArcBox => ({ x0: lerp(a.x0, b.x0, t), x1: lerp(a.x1, b.x1, t), y0: lerp(a.y0, b.y0, t), y1: lerp(a.y1, b.y1, t), o: lerp(a.o, b.o, t) });

/** True when `id` is `ancestor` or sits under it. */
export function isUnder(flat: Map<string, FlatArc>, id: string, ancestor: string): boolean {
  for (let at = flat.get(id); at; at = at.parent ? flat.get(at.parent) : undefined) if (at.id === ancestor) return true;
  return false;
}
