/** The outline of a box with notches cut out of its edges. Pure numbers in, an SVG path out; no DOM. */

export type NotchEdge = "top" | "right" | "bottom" | "left";

export interface Notch {
  edge: NotchEdge;
  /** Where the cut starts and ends along the edge, from the left (top and bottom) or the top (left and right), in px. */
  start: number;
  end: number;
  /** How far the cut reaches into the box, in px. */
  depth: number;
  /** Radius of the two corners at the bottom of the cut. Default: `fillet`. */
  radius?: number;
}

export interface NotchPathOptions {
  /** Radius of the box's own corners. */
  radius?: number;
  /** Radius of the curves that lead from the edge into a cut. */
  fillet?: number;
  /** Draws the outline this far inside the box, so a stroke on it is not cut off. */
  inset?: number;
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/* Adapted from Passopla/notches-ui (MIT, Copyright (c) 2026 Amanzi Connexions (Pty) Ltd) registry/notch/lib/build-notch-path.ts at 523f4de. */
const r2 = (n: number) => Math.round(n * 100) / 100;
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/**
 * How much of a lip between two cuts (or between a cut and a corner) is gone when the lip is `width` wide: 0 while
 * both of its rounded ends fit, 1 once it would only be a splinter. In between it sinks, so two cuts that slide
 * together merge and part again without a jump.
 */
const sink = (width: number, room: number) => smooth((room - width) / (room * 0.3));

/** The cut as a rectangle in box coordinates; `depth` can be another than the cut's own. */
function rect(edge: NotchEdge, a: number, b: number, depth: number, w: number, h: number): Rect {
  if (edge === "top") return { x0: a, x1: b, y0: 0, y1: depth };
  if (edge === "bottom") return { x0: a, x1: b, y0: h - depth, y1: h };
  if (edge === "left") return { x0: 0, x1: depth, y0: a, y1: b };
  return { x0: w - depth, x1: w, y0: a, y1: b };
}

/** An SVG path (all arcs and straight lines) of a `width` × `height` box minus its notches. "" for an empty box. */
export function notchPath(width: number, height: number, notches: readonly Notch[], { radius = 24, fillet = 14, inset = 0 }: NotchPathOptions = {}): string {
  const w = width - inset * 2;
  const h = height - inset * 2;
  if (!(w > 1) || !(h > 1)) return "";
  const cuts: Rect[] = [];
  /** Radii of corners that are not the default ones, by "x,y". */
  const corners = new Map<string, number>();
  const mark = (x: number, y: number, r: number) => corners.set(`${r2(x)},${r2(y)}`, r);

  const lanes = {} as Record<NotchEdge, { a: number; b: number; v: number }[]>;
  for (const edge of ["top", "right", "bottom", "left"] as const) {
    const flat = edge === "top" || edge === "bottom";
    const len = flat ? w : h;
    const deep = flat ? h : w;
    const lane = notches
      .filter((n) => n.edge === edge && n.depth > inset + 0.05 && n.end > n.start)
      .map((n) => ({ a: Math.max(0, n.start - inset), b: Math.min(len, n.end - inset), v: Math.min(deep, n.depth - inset), r: n.radius ?? fillet }))
      .filter((n) => n.b - n.a > 0.05)
      .sort((p, q) => p.a - q.a);
    lanes[edge] = lane;
    for (const n of lane) {
      const c = rect(edge, n.a, n.b, n.v, w, h);
      cuts.push(c);
      // The two corners at the bottom of the cut follow what sits in it.
      if (edge === "top" || edge === "bottom") {
        const y = edge === "top" ? c.y1 : c.y0;
        mark(c.x0, y, n.r);
        mark(c.x1, y, n.r);
      } else {
        const x = edge === "left" ? c.x1 : c.x0;
        mark(x, c.y0, n.r);
        mark(x, c.y1, n.r);
      }
    }
    // Lips between neighbours.
    let reach = lane[0];
    for (let i = 1; i < lane.length; i++) {
      const next = lane[i];
      const gone = next.a > reach.b ? sink(next.a - reach.b, fillet * 2) : 0;
      if (gone > 0) cuts.push(rect(edge, reach.b, next.a, Math.min(reach.v, next.v) * gone, w, h));
      if (next.b > reach.b) reach = next;
    }
  }

  // Lips between a cut and a corner of the box. The two edges that meet there are worked out together: a corner one of
  // them has taken leaves the other less room, and a corner that hangs on by a thread goes as a whole.
  for (const [flat, tall] of [["top", "left"], ["top", "right"], ["bottom", "right"], ["bottom", "left"]] as const) {
    const room = radius + fillet;
    const lips = (edge: NotchEdge, fromStart: boolean, len: number) => lanes[edge].map((n) => ({ lip: fromStart ? n.a : len - n.b, v: n.v, gone: sink(fromStart ? n.a : len - n.b, room) }));
    const fs = lips(flat, tall === "left", w);
    const ts = lips(tall, flat === "top", h);
    for (const f of fs)
      for (const t of ts) {
        // The way that is left between the two cuts, straight or slanting.
        const way = Math.hypot(Math.max(0, f.lip - t.v), Math.max(0, t.lip - f.v));
        const both = Math.max(sink(way, fillet * 2), f.gone * sink(t.lip - f.v, room), t.gone * sink(f.lip - t.v, room));
        // Its two sides run out at the same moment, so it never thins to a hook.
        f.gone = Math.max(f.gone, Math.min(1, both * Math.max(1, t.v / f.lip)));
        t.gone = Math.max(t.gone, Math.min(1, both * Math.max(1, f.v / t.lip)));
      }
    const across = Math.max(0, ...ts.map((n) => n.v * n.gone));
    const down = Math.max(0, ...fs.map((n) => n.v * n.gone));
    for (const { lip, v, gone } of fs) if (lip > 0 && gone > 0) cuts.push(tall === "left" ? rect(flat, 0, lip, v * gone, w, h) : rect(flat, w - lip, w, v * gone, w, h));
    for (const { lip, v, gone } of ts) if (lip > 0 && gone > 0) cuts.push(flat === "top" ? rect(tall, 0, lip, v * gone, w, h) : rect(tall, h - lip, h, v * gone, w, h));
    // Wherever the corner ends up, it keeps the box's own radius.
    const x = tall === "left" ? across : w - across;
    const y = flat === "top" ? down : h - down;
    mark(x, y, radius);
    if (down > 0) mark(tall === "left" ? 0 : w, y, radius);
    if (across > 0) mark(x, flat === "top" ? 0 : h, radius);
  }

  return trace(w, h, cuts, corners, fillet)
    .map((loop) => draw(loop, inset))
    .join("");
}

interface Vertex {
  x: number;
  y: number;
  r: number;
  /** The corner sticks out (true) or cuts in (false). */
  out: boolean;
}

/** Walks round what is left of the box once the cuts are taken away. Usually one loop; more if cuts meet across it. */
function trace(w: number, h: number, cuts: readonly Rect[], corners: ReadonlyMap<string, number>, fillet: number): Vertex[][] {
  const axis = (values: number[], max: number) => [...new Set([0, max, ...values].map((v) => r2(Math.min(max, Math.max(0, v)))))].sort((a, b) => a - b);
  const xs = axis(cuts.flatMap((c) => [c.x0, c.x1]), r2(w));
  const ys = axis(cuts.flatMap((c) => [c.y0, c.y1]), r2(h));
  const cols = xs.length - 1;
  const rows = ys.length - 1;
  const full = new Uint8Array(cols * rows).fill(1);
  for (let j = 0; j < rows; j++) {
    const cy = (ys[j] + ys[j + 1]) / 2;
    for (let i = 0; i < cols; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      if (cuts.some((c) => cx > c.x0 && cx < c.x1 && cy > c.y0 && cy < c.y1)) full[j * cols + i] = 0;
    }
  }
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < cols && j < rows && full[j * cols + i] === 1;

  // Boundary steps, clockwise: 0 right, 1 down, 2 left, 3 up. Keyed by the grid point they leave from.
  const steps = new Map<number, number[]>();
  const id = (i: number, j: number) => j * (cols + 1) + i;
  const add = (from: number, dir: number) => {
    const list = steps.get(from);
    if (list) list.push(dir);
    else steps.set(from, [dir]);
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (!at(i, j)) continue;
      if (!at(i, j - 1)) add(id(i, j), 0);
      if (!at(i + 1, j)) add(id(i + 1, j), 1);
      if (!at(i, j + 1)) add(id(i + 1, j + 1), 2);
      if (!at(i - 1, j)) add(id(i, j + 1), 3);
    }

  const hop = [1, cols + 1, -1, -(cols + 1)];
  const loops: Vertex[][] = [];
  while (steps.size) {
    const [start, dirs] = steps.entries().next().value as [number, number[]];
    const loop: Vertex[] = [];
    let here = start;
    const first = dirs[0];
    let dir = first;
    let area = 0;
    do {
      const list = steps.get(here);
      if (!list) break;
      const k = Math.max(0, list.indexOf(dir));
      list.splice(k, 1);
      if (!list.length) steps.delete(here);
      const x0 = xs[here % (cols + 1)];
      const y0 = ys[Math.floor(here / (cols + 1))];
      here += hop[dir];
      const x = xs[here % (cols + 1)];
      const y = ys[Math.floor(here / (cols + 1))];
      area += (x0 * y - x * y0) / 2;
      const outs = here === start && !steps.get(here)?.length ? [first] : (steps.get(here) ?? [first]);
      // Where two pieces touch at a point, turning right keeps to the same piece.
      const next = outs.includes((dir + 1) % 4) ? (dir + 1) % 4 : outs.includes(dir) ? dir : outs[0];
      if (next !== dir) {
        const out = next === (dir + 1) % 4;
        loop.push({ x, y, out, r: corners.get(`${x},${y}`) ?? fillet });
      }
      dir = next;
    } while (here !== start || steps.get(here)?.length);
    if (Math.abs(area) > 24 && loop.length > 3) loops.push(loop);
  }
  return loops;
}

/** Rounds a loop's corners. Two that share a side too short for both shrink together, the way CSS radii do. */
function draw(loop: readonly Vertex[], inset: number): string {
  const n = loop.length;
  const len = loop.map((p, i) => {
    const q = loop[(i + 1) % n];
    return Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
  });
  const fit = loop.map((p, i) => len[i] / Math.max(len[i], p.r + loop[(i + 1) % n].r, 0.001));
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = loop[i];
    const before = loop[(i + n - 1) % n];
    const after = loop[(i + 1) % n];
    const r = r2(p.r * Math.min(fit[i], fit[(i + n - 1) % n]));
    const from = [p.x + Math.sign(before.x - p.x) * r + inset, p.y + Math.sign(before.y - p.y) * r + inset];
    const to = [p.x + Math.sign(after.x - p.x) * r + inset, p.y + Math.sign(after.y - p.y) * r + inset];
    d += `${i ? "L" : "M"}${r2(from[0])},${r2(from[1])}`;
    if (r > 0) d += `A${r},${r} 0 0 ${p.out ? 1 : 0} ${r2(to[0])},${r2(to[1])}`;
  }
  return `${d}Z`;
}
