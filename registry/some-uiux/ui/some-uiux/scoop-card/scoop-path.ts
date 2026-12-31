/** The outline of a rounded box with one round scoop in an edge. Pure numbers in, an SVG path out; no DOM. */

export type ScoopEdge = "top" | "right" | "bottom" | "left";

export interface ScoopPathOptions {
  /** The edge the scoop is in. */
  edge: ScoopEdge;
  /** Middle of the scoop along that edge, from the left or the top, in px. */
  at: number;
  /** How far the scoop reaches into the box, in px. Below 0 the edge swells outward instead. */
  depth: number;
  /** Radius of the scoop's circle. */
  cut: number;
  /** Radius of the curves that lead from the edge into the scoop. */
  fillet: number;
  /** Radius of the box's corners. */
  radius: number;
  /** Draws the outline this far inside the box, so a stroke on it is not cut off. */
  inset?: number;
}

const f = (n: number) => Math.round(n * 100) / 100;

/** Half the length of edge a scoop takes up, fillets included. */
export function scoopReach(depth: number, cut: number, fillet: number): number {
  const s = Math.min(Math.abs(depth), 2 * (cut + fillet) - 0.01);
  const rise = fillet - (s - cut);
  return Math.sqrt(Math.max(0, (cut + fillet) ** 2 - rise ** 2));
}

/**
 * Three arcs that touch without a corner: fillet, circle, fillet. The circle keeps its radius at every depth and only
 * moves, so a scoop that closes looks like the round thing in it being drawn out through the edge.
 */
export function scoopPath(width: number, height: number, { edge, at, depth, cut, fillet, radius, inset = 0 }: ScoopPathOptions): string {
  const w = width - inset * 2;
  const h = height - inset * 2;
  if (!(w > 1) || !(h > 1)) return "";
  const across = edge === "top" || edge === "bottom";
  const len = across ? w : h;
  const thick = across ? h : w;
  // Everything is worked out as if the edge were the top one, then turned: a rotation keeps the arcs' direction.
  const turn: Record<ScoopEdge, (u: number, v: number) => [number, number]> = {
    top: (u, v) => [u, v],
    right: (u, v) => [w - v, u],
    bottom: (u, v) => [w - u, h - v],
    left: (u, v) => [v, h - u],
  };
  const p = (u: number, v: number) => {
    const [x, y] = turn[edge](u, v);
    return `${f(x + inset)},${f(y + inset)}`;
  };
  const mid = edge === "bottom" || edge === "left" ? len - (at - inset) : at - inset;
  const room = Math.min(mid, len - mid);
  const s = Math.min(Math.abs(depth) - (depth > 0 ? inset : 0), 2 * (cut + fillet) - 0.01);
  // On an edge that is hardly longer than the scoop, first its two corners get tighter, then the curves beside the scoop.
  const bend = s > 0.05 && scoopReach(s, cut, fillet) > room ? Math.max(0, (room ** 2 - cut ** 2 + (s - cut) ** 2) / (2 * s)) : fillet;
  const reach = s > 0.05 ? scoopReach(s, cut, bend) : 0;
  const far = Math.max(0, Math.min(radius, w / 2, h / 2));
  const r = Math.max(0, Math.min(far, room - reach));
  let d = `M${p(r, 0)}`;
  if (s > 0.05) {
    const sign = depth > 0 ? 1 : -1;
    const rise = bend - (s - cut);
    const t = cut / (cut + bend);
    const dip = sign * (s - cut + rise * t);
    const [lead, round] = sign > 0 ? [1, 0] : [0, 1];
    d += `L${p(mid - reach, 0)}A${f(bend)},${f(bend)} 0 0 ${lead} ${p(mid - reach * t, dip)}`;
    d += `A${f(cut)},${f(cut)} 0 ${rise < 0 ? 1 : 0} ${round} ${p(mid + reach * t, dip)}`;
    d += `A${f(bend)},${f(bend)} 0 0 ${lead} ${p(mid + reach, 0)}`;
  }
  const corner = (c: number, u: number, v: number) => (c > 0 ? `A${f(c)},${f(c)} 0 0 1 ${p(u, v)}` : `L${p(u, v)}`);
  d += `L${p(len - r, 0)}${corner(r, len, r)}L${p(len, thick - far)}${corner(far, len - far, thick)}L${p(far, thick)}${corner(far, 0, thick - far)}L${p(0, r)}${corner(r, r, 0)}Z`;
  return d;
}
