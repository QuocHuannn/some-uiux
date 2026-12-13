/** Squarified treemap layout and the merge of tiles too small to read. Pure. */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Item<T> {
  v: number;
  data: T;
}
export type Placed<T> = Item<T> & Rect;

/** Squarify `items` (largest first) into the box. Ratio 1 keeps tiles near square. */
function squarify<T>(items: Item<T>[], w: number, h: number): Placed<T>[] {
  const nodes = items.map((it, i) => ({ it, i })).sort((a, b) => b.it.v - a.it.v || a.i - b.i);
  const out: Placed<T>[] = [];
  let x0 = 0;
  let y0 = 0;
  let value = nodes.reduce((n, a) => n + a.it.v, 0);
  let i0 = 0;
  let i1 = 0;
  const n = nodes.length;
  while (i0 < n) {
    const dx = w - x0;
    const dy = h - y0;
    let sum = nodes[i1++]!.it.v;
    let min = sum;
    let max = sum;
    const alpha = Math.max(dy / dx, dx / dy) / value;
    let beta = sum * sum * alpha;
    let best = Math.max(max / beta, beta / min);
    for (; i1 < n; ++i1) {
      const v = nodes[i1]!.it.v;
      sum += v;
      if (v < min) min = v;
      if (v > max) max = v;
      beta = sum * sum * alpha;
      const r = Math.max(max / beta, beta / min);
      if (r > best) {
        sum -= v;
        break;
      }
      best = r;
    }
    const row = nodes.slice(i0, i1);
    if (dx < dy) {
      const yy = value ? y0 + (dy * sum) / value : h;
      let x = x0;
      for (const r of row) {
        const rw = (w - x0) * (r.it.v / sum);
        out.push({ ...r.it, x, y: y0, w: rw, h: yy - y0 });
        x += rw;
      }
      y0 = yy;
    } else {
      const xx = value ? x0 + (dx * sum) / value : w;
      let y = y0;
      for (const r of row) {
        const rh = (h - y0) * (r.it.v / sum);
        out.push({ ...r.it, x: x0, y, w: xx - x0, h: rh });
        y += rh;
      }
      x0 = xx;
    }
    value -= sum;
    i0 = i1;
  }
  return out;
}

export const place = <T>(items: Item<T>[], w: number, h: number, gap: number): Placed<T>[] =>
  items.length ? squarify(items, w + gap, h + gap).map((r) => ({ ...r, w: r.w - gap, h: r.h - gap })) : [];

export const MIN_W = 64;
export const MIN_H = 40;

/**
 * Lay out `items`; while a tile is too narrow or short to read, the first such tile and every smaller one fold into
 * one "N + more" tile (a lone small tile joins the next larger one). `merge` builds the folded item from its members.
 * `fixed` items (free room) are placed but never folded.
 */
export function placeMerged<T>(items: Item<T>[], w: number, h: number, gap: number, merge: (members: Item<T>[]) => Item<T>, fixed: (t: T) => boolean = () => false): Placed<T>[] {
  let list = items;
  for (let guard = 0; guard < 12; guard++) {
    const placed = place(list, w, h, gap);
    const movable = placed.filter((p) => !fixed(p.data));
    const bad = movable.findIndex((p) => p.w < MIN_W || p.h < MIN_H);
    if (bad < 0 || movable.length < 2) return placed;
    const from = bad === movable.length - 1 ? bad - 1 : bad;
    const members = movable.slice(from).map(({ v, data }) => ({ v, data }));
    const merged = merge(members);
    const gone = new Set(members.map((m) => m.data));
    // The folded tile goes after the rest, so a tie in size keeps the unfolded tile first.
    list = [...list.filter((it) => !gone.has(it.data)), merged];
  }
  return place(list, w, h, gap);
}
