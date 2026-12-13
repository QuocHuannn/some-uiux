/** @registry part-of="agent-office" */
/**
 * Where each speech bubble goes: above its figure where it can, else beside or below, so that no bubble covers a
 * figure, another bubble or a handoff path. Canvas px throughout; no DOM.
 */
import type { Pt } from "./office-iso";

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface BubbleIn {
  id: string;
  /** Over the head: the tail points here when the bubble is above. */
  anchor: Pt;
  /** Under the feet: the tail points here when the bubble is below. */
  feet: Pt;
  w: number;
  h: number;
  /** The figure's own picture. */
  self: Rect;
}

export interface BubblePlace {
  /** The bubble's left edge and its edge nearest the figure (bottom when above, top when below). */
  x: number;
  y: number;
  below: boolean;
  /** The tail's x from the bubble's left edge. */
  tail: number;
}

const GAP = 9;

const area = (a: Rect, b: Rect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** An estimate of a bubble's size in canvas px, from its words (12px first line, 13.5px second). */
export function bubbleSize(first: { name: string; state: string; tool?: string; review?: string }, text?: string): { w: number; h: number } {
  const line1 = 15 + first.name.length * 7.2 + 5 + first.state.length * 6.4 + (first.tool ? 6 + first.tool.length * 7.3 : 0) + (first.review ? 18 + first.review.length * 7 : 0);
  const line2 = text ? text.length * 7.05 : 0;
  return { w: Math.ceil(Math.max(line1, line2) + 24), h: text ? 52 : 32 };
}

/**
 * Places the bubbles: each takes the cheapest of its candidate spots (centred above costs least, then shifted, then
 * below), where covering a figure, another bubble or a path costs most. Several orders are tried (each bubble first
 * once) and the arrangement with the lowest total wins. `figures` are every figure's picture, `paths` the handoff
 * paths, `view` the canvas, `labels` the quads of the room and desk labels, which bubbles keep off above all.
 */
export function placeBubbles(items: BubbleIn[], figures: Rect[], paths: Pt[][], view: Rect, labels: Pt[][] = []): Map<string, BubblePlace> {
  const labelDots = labels.flatMap(quadDots);
  let best = { cost: Infinity, out: new Map<string, BubblePlace>() };
  for (let k = -1; k < items.length; k++) {
    const order = k < 0 ? items : [items[k], ...items.slice(0, k), ...items.slice(k + 1)];
    const r = placeInOrder(order, figures, paths, view, labelDots);
    if (r.cost < best.cost) best = r;
    if (r.cost === 0) break;
  }
  return best.out;
}

/** How much less a candidate is liked, in the same units as the area it covers. */
const PREFER = [0, 140, 140, 260, 260, 2600, 2600, 2800, 1400, 1400];

/** Points spread over a label's quad (corners in order), so a bubble over any part of the words counts them. */
function quadDots([a, b, , d]: Pt[]): Pt[] {
  const nu = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
  const nv = Math.max(2, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / 6));
  const out: Pt[] = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = i / nu;
      const v = j / nv;
      out.push([a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v]);
    }
  return out;
}

/** What covering one point of a label's words costs: more than any other spot inside the view. */
const ON_LABEL = 4000;

function placeInOrder(items: BubbleIn[], figures: Rect[], paths: Pt[][], view: Rect, labelDots: Pt[]): { cost: number; out: Map<string, BubblePlace> } {
  const placed: Rect[] = [];
  const out = new Map<string, BubblePlace>();
  let total = 0;
  // Points along the paths, so a bubble that sits over one counts it.
  const dots: Pt[] = [];
  for (const p of paths)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
      for (let k = 0; k <= n; k++) dots.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
  for (const it of items) {
    const { w, h, anchor: [ax, ay], feet: [fx, fy] } = it;
    const above = (left: number): [Rect, BubblePlace] => [
      { left, top: ay - GAP - h, right: left + w, bottom: ay - GAP },
      { x: left, y: ay - GAP, below: false, tail: ax - left },
    ];
    const below = (left: number): [Rect, BubblePlace] => [
      { left, top: fy + GAP, right: left + w, bottom: fy + GAP + h },
      { x: left, y: fy + GAP, below: true, tail: fx - left },
    ];
    const candidates = [
      above(ax - w / 2),
      above(ax - w * 0.25),
      above(ax - w * 0.75),
      above(ax - 22),
      above(ax - w + 22),
      below(fx - 22),
      below(fx - w + 22),
      below(fx - w / 2),
      above(ax - w / 2 + w * 0.6),
      above(ax - w / 2 - w * 0.6),
    ];
    let best: BubblePlace | undefined;
    let bestRect: Rect | undefined;
    let bestCost = Infinity;
    for (const [c, [r, place]] of candidates.entries()) {
      let cost = PREFER[c];
      for (const p of placed) cost += area(r, p) * 4;
      for (const f of figures) cost += area(r, f) * (f === it.self ? 6 : 2);
      for (const [x, y] of dots) if (x > r.left - 4 && x < r.right + 4 && y > r.top - 4 && y < r.bottom + 4) cost += 160;
      for (const [x, y] of labelDots) if (x > r.left - 3 && x < r.right + 3 && y > r.top - 3 && y < r.bottom + 3) cost += ON_LABEL;
      const out = Math.max(0, view.left - r.left) + Math.max(0, r.right - view.right) + Math.max(0, view.top - r.top) + Math.max(0, r.bottom - view.bottom);
      cost += out * h * 3;
      if (cost < bestCost) {
        bestCost = cost;
        best = place;
        bestRect = r;
        if (cost === 0) break;
      }
    }
    if (!best || !bestRect) continue;
    total += bestCost;
    best.tail = Math.min(w - 14, Math.max(14, best.tail));
    placed.push(bestRect);
    out.set(it.id, best);
  }
  return { cost: total, out };
}
