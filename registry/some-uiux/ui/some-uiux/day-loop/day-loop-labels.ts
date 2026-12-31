/* Where the names on the board go, so that they stay off the band, the pegs and each other. No React, no DOM. */

import type { Dot, Peg } from "./day-loop-band";

/** To which side of its peg a name stands: -1, 0 or 1 across and down. */
export type Side = readonly [x: -1 | 0 | 1, y: -1 | 0 | 1];

export interface Name extends Peg {
  /** As the board will roughly draw it, in board units. */
  width: number;
  height: number;
  /** The sides it may stand on. Default all of them. */
  sides?: readonly Side[];
  /** The names that come first get a place first. */
  first?: boolean;
}

export interface Spot {
  side: Side;
  /** From the middle of the peg to the name, across and down. */
  off: number;
  /** There is no room for it: it would cover a peg or another name. */
  hidden: boolean;
}

/** Below first, then above, beside, and the corners. */
export const SIDES: readonly Side[] = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];

interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

const between = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));

function boxOf(n: Name, side: Side, off: number, board: { width: number; height: number }): Box {
  const l = between(n.x + side[0] * off + (side[0] - 1) * (n.width / 2), 4, board.width - n.width - 4);
  const t = between(n.y + side[1] * off + (side[1] - 1) * (n.height / 2), 4, board.height - n.height - 4);
  return { l, t, r: l + n.width, b: t + n.height };
}

/** How much of a name there would cover pegs and other names. */
function covers(at: Box, own: string, names: readonly Name[], boxes: ReadonlyMap<string, Box>): number {
  let sum = 0;
  for (const n of names) {
    const d = Math.hypot(n.x - between(n.x, at.l, at.r), n.y - between(n.y, at.t, at.b));
    if (d < n.r) sum += 20 + (n.r - d);
    const o = n.id === own ? undefined : boxes.get(n.id);
    if (!o) continue;
    const [w, h] = [Math.min(at.r, o.r) - Math.max(at.l, o.l), Math.min(at.b, o.b) - Math.max(at.t, o.t)];
    if (w > -4 && h > -1) sum += 14 + (Math.max(0, w) * Math.max(0, h)) / 40;
  }
  return sum;
}
/** How much of the band would run through it. */
function crossed(at: Box, band: readonly Dot[], half: number): number {
  let sum = 0;
  for (let i = 1; i < band.length; i++) {
    const [a, b] = [band[i - 1]!, band[i]!];
    // The dots are close enough together: the middle of each piece stands for it.
    const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (x > at.l - half && x < at.r + half && y > at.t - half && y < at.b + half) sum += 1.5 + Math.hypot(b[0] - a[0], b[1] - a[1]) / 6;
  }
  return sum;
}

/** The best spot for every name. Each looks again a few times, because the others move too. `half` is half the width of the band. */
export function placeNames(names: readonly Name[], band: readonly Dot[], half: number, board: { width: number; height: number }): Map<string, Spot> {
  const spots = new Map<string, Spot>();
  let boxes = new Map<string, Box>();
  // What the band and the edges of the board say does not change from round to round.
  const all = new Map(
    names.map((n) => [
      n.id,
      (n.sides ?? SIDES).flatMap((side, rank) =>
        // Beside the peg, or on the far side of a band that runs around it.
        [0, half * 2].map((far) => {
          const off = (side[0] && side[1] ? n.r * 0.72 + 3 : n.r + 6) + far;
          const box = boxOf(n, side, off, board);
          return { side, off, box, cost: rank * 0.35 + (far ? 1 : 0) + crossed(box, band, half) };
        }),
      ),
    ]),
  );
  const choose = (n: Name) => {
    let best = all.get(n.id)![0]!;
    let [least, hidden] = [Infinity, false];
    for (const c of all.get(n.id)!) {
      const over = covers(c.box, n.id, names, boxes);
      if (c.cost + over < least) [best, least, hidden] = [c, c.cost + over, over > 0];
    }
    const was = spots.get(n.id);
    spots.set(n.id, { side: best.side, off: best.off, hidden });
    boxes.set(n.id, best.box);
    return !was || was.side !== best.side || was.off !== best.off;
  };
  for (let round = 0; round < 4; round++) if (!names.map(choose).some(Boolean)) break;
  if (![...spots.values()].some((s) => s.hidden)) return spots;
  // Too many for the board: who comes first is shown, and nobody makes room for a name that is not.
  boxes = new Map();
  for (const n of [...names].sort((a, b) => Number(!!b.first) - Number(!!a.first))) {
    choose(n);
    if (spots.get(n.id)!.hidden) boxes.delete(n.id);
  }
  return spots;
}
