/** @registry part-of="canvas-kit" */

/** A pan and zoom: world point (wx, wy) draws at (x + wx * k, y + wy * k). */
export interface View {
  x: number;
  y: number;
  k: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Pad {
  t: number;
  r: number;
  b: number;
  l: number;
}

export const MIN_K = 0.25;
export const MAX_K = 2;

export const clampK = (k: number, min = MIN_K, max = MAX_K) => Math.min(max, Math.max(min, k));

/** Zoom to `k`, keeping the world point under the screen point (px, py) where it is. */
export function zoomAt(v: View, k: number, px: number, py: number, min = MIN_K, max = MAX_K): View {
  const next = clampK(k, min, max);
  const wx = (px - v.x) / v.k;
  const wy = (py - v.y) / v.k;
  return { k: next, x: px - wx * next, y: py - wy * next };
}

/** The view that shows `bounds` inside a `size` box with `pad` around it, zoomed no further than `maxK`. */
export function fitView(bounds: Rect, size: { w: number; h: number }, pad: Pad | number = 40, maxK = 1, min = MIN_K): View {
  const p: Pad = typeof pad === "number" ? { t: pad, r: pad, b: pad, l: pad } : pad;
  const aw = Math.max(1, size.w - p.l - p.r);
  const ah = Math.max(1, size.h - p.t - p.b);
  const k = clampK(Math.min(aw / Math.max(1, bounds.w), ah / Math.max(1, bounds.h), maxK), min);
  return { k, x: p.l + (aw - bounds.w * k) / 2 - bounds.x * k, y: p.t + (ah - bounds.h * k) / 2 - bounds.y * k };
}

/** Bounds of a set of rects; a unit box at the origin when there are none. */
export function boundsOf(rects: Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, w: 1, h: 1 };
  const x1 = Math.min(...rects.map((r) => r.x));
  const y1 = Math.min(...rects.map((r) => r.y));
  const x2 = Math.max(...rects.map((r) => r.x + r.w));
  const y2 = Math.max(...rects.map((r) => r.y + r.h));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export const screenToWorld = (v: View, sx: number, sy: number) => ({ x: (sx - v.x) / v.k, y: (sy - v.y) / v.k });

/** A smooth wire from (x1, y1) to (x2, y2): leaves rightwards, arrives from the left, loops out when the target is behind. */
export function wirePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const pull = Math.max(40, Math.abs(dx) * 0.5);
  return `M${x1},${y1} C${x1 + pull},${y1} ${x2 - pull},${y2} ${x2},${y2}`;
}

/** The midpoint of a wire made by wirePath (t = 0.5 of the cubic). */
export function wireMid(x1: number, y1: number, x2: number, y2: number) {
  const pull = Math.max(40, Math.abs(x2 - x1) * 0.5);
  const c1 = x1 + pull;
  const c2 = x2 - pull;
  return { x: (x1 + 3 * c1 + 3 * c2 + x2) / 8, y: (y1 + y2) / 2 };
}

/** Would adding the link from -> to close a loop? `next` lists the ids each id leads to. */
export function reaches(next: (id: string) => string[], from: string, target: string): boolean {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const id = stack.pop()!;
    if (id === target) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...next(id));
  }
  return false;
}

export const roundK = (k: number) => `${Math.round(k * 100)}%`;
