/**
 * The wall: every thing takes one cell, a few take four. Pure functions, for the server and the browser alike.
 *
 * How many big ones: about one in six, and just so many that the last row is full. Which: in each stretch of the list,
 * the one with the most to show. Where: the first pattern that leaves no hole.
 */

/** Where a tile lies: its row and column (from 1), and 2 when it is a big one. */
export type WallCell = [row: number, column: number, span: 1 | 2];

/** The columns big tiles start in, tried in turn. */
const SPOTS: Record<number, number[][]> = {
  2: [[0]],
  4: [[0, 2, 1, 2], [2, 0, 1, 0], [0, 2], [2, 0], [0], [2]],
  5: [[0, 3, 1, 2], [3, 0, 2], [0, 3], [3, 0], [0, 2, 3]],
  6: [[0, 4, 2, 3, 1], [4, 0, 2], [0, 4], [2, 0, 4], [0, 2, 4]],
};

/** Lays `n` tiles out on `cols` columns as `grid-auto-flow: dense` would, with each big one starting in the next of `spots`. */
function lay(big: ReadonlySet<number>, n: number, cols: number, spots: number[]): { cells: WallCell[]; holes: number } {
  const used = new Set<number>();
  const free = (r: number, c: number) => c < cols && !used.has(r * cols + c);
  const cells: WallCell[] = [];
  let b = 0;
  let rows = 0;
  for (let i = 0; i < n; i++) {
    const span = big.has(i) ? 2 : 1;
    const want = span === 2 ? spots[b++ % spots.length] : -1;
    for (let p = 0; ; p++) {
      const r = Math.floor(p / cols);
      const c = p % cols;
      if (want >= 0 && c !== want) continue;
      if (!(span === 1 ? free(r, c) : free(r, c) && free(r, c + 1) && free(r + 1, c) && free(r + 1, c + 1))) continue;
      for (let y = 0; y < span; y++) for (let x = 0; x < span; x++) used.add((r + y) * cols + c + x);
      cells.push([r + 1, c + 1, span]);
      rows = Math.max(rows, r + span);
      break;
    }
  }
  return { cells, holes: rows * cols - used.size };
}

/**
 * The cells of a list on `cols` columns (2, 4, 5 or 6). `merits`: how much each thing has to show, in list order.
 * `ranked`: the list is a search's answer, so its first thing is a big one.
 */
export function wallPlan(merits: number[], cols: number, ranked = false): WallCell[] {
  const n = merits.length;
  const big = new Set<number>();
  if (n > 3) {
    const aim = Math.max(1, n / (cols === 2 ? 5 : 6.5));
    const full: number[] = [];
    for (let k = 0; k * 3 <= n + cols; k++) if ((n + 3 * k) % cols === 0) full.push(k);
    const many = full.sort((a, b) => Math.abs(a - aim) - Math.abs(b - aim))[0] ?? Math.round(aim);
    // The last one early enough that the small ones after it fill the cells beside it.
    const step = Math.max(1, n - (cols - 2) * 2) / Math.max(1, many);
    for (let b = 0; b < many; b++) {
      const from = Math.floor(b * step);
      let top = from;
      if (!(ranked && b === 0)) for (let i = from; i < Math.max(from + 1, Math.floor((b + 1) * step)) && i < n; i++) if (merits[i] > merits[top]) top = i;
      big.add(top);
    }
  }
  let best = lay(big, n, cols, [0]);
  for (const spots of SPOTS[cols] ?? [[0]]) {
    const plan = lay(big, n, cols, spots);
    if (plan.holes < best.holes || spots === SPOTS[cols]?.[0]) best = plan;
    if (!best.holes) break;
  }
  return best.cells;
}
