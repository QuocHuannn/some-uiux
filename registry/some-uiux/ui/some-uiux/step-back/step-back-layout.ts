/** @registry part-of="step-back" */
/** Where every screen hangs on the wall, and how the camera gets from one place to another. Plain numbers in px. */

export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Wall {
  /** How big a screen is drawn from afar, against its real size. */
  scale: number;
  tiles: Tile[];
}
export interface Camera {
  x: number;
  y: number;
  k: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Room for a name over each screen. */
export const LABEL = 26;

/** How much of a long screen is shown from afar, in window heights: the more screens there are, the less of each. */
export const reachOf = (count: number) => (count <= 4 ? 1.7 : count <= 8 ? 1.35 : 1.15);

/**
 * Hangs screens of one width and different heights in rows, in reading order, as large as they all fit. Tries every
 * number of columns and keeps the one that draws them biggest.
 */
export function hang(heights: number[], width: number, height: number, rtl = false): Wall {
  const n = heights.length;
  const gap = clamp(width * 0.03, 12, 30);
  const pad = clamp(width * 0.045, 14, 44);
  let best = { scale: 0, cols: 1 };
  const rowsOf = (cols: number) => Array.from({ length: Math.ceil(n / cols) }, (_, r) => Math.max(...heights.slice(r * cols, r * cols + cols)));
  for (let cols = 1; cols <= n; cols++) {
    const rows = rowsOf(cols);
    const across = (width - pad * 2 - gap * (cols - 1)) / (cols * width);
    const down = (height - pad * 2 - (gap * 0.75) * (rows.length - 1) - LABEL * rows.length) / rows.reduce((a, b) => a + b, 0);
    const scale = Math.min(across, down, 0.64);
    if (scale > best.scale + 1e-4) best = { scale, cols };
  }
  const { cols } = best;
  const scale = Math.max(best.scale, 0.02);
  const rows = rowsOf(cols);
  const w = width * scale;
  const left = (width - cols * w - (cols - 1) * gap) / 2;
  const tall = rows.reduce((a, b) => a + b * scale + LABEL, 0) + gap * 0.75 * (rows.length - 1);
  const tiles: Tile[] = [];
  let y = Math.max(0, (height - tall) / 2);
  rows.forEach((row, r) => {
    for (let c = 0; c < cols && r * cols + c < n; c++) {
      const x = left + c * (w + gap);
      tiles.push({ x: rtl ? width - x - w : x, y: y + LABEL, w, h: heights[r * cols + c]! * scale });
    }
    y += LABEL + row * scale + gap * 0.75;
  });
  return { scale, tiles };
}

/**
 * The camera `p` of the way from one place to another (a spring may take p a little past 1). The zoom runs in log scale,
 * so it looks even, and the shift follows the zoom, so the place aimed at grows where it is and does not swing by.
 */
export function between(a: Camera, b: Camera, p: number): Camera {
  const k = a.k * (b.k / a.k) ** p;
  const w = Math.abs(b.k - a.k) < 1e-3 ? p : (k - a.k) / (b.k - a.k);
  return { k, x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w };
}

/** The tile an arrow key goes to from `at`: the nearest one that way, a neighbour in the same row or column first. */
export function neighbour(tiles: Tile[], at: number, key: string): number {
  const me = tiles[at];
  if (!me) return at;
  const cx = (t: Tile) => t.x + t.w / 2;
  const across = key === "ArrowLeft" || key === "ArrowRight";
  const sign = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  let best = at;
  let least = Infinity;
  tiles.forEach((t, i) => {
    if (i === at) return;
    const dx = cx(t) - cx(me);
    const dy = t.y - me.y;
    const along = (across ? dx : dy) * sign;
    const off = Math.abs(across ? dy : dx);
    if (along < 1 || (across && off > 1)) return;
    const d = along + off * 3;
    if (d < least) {
      least = d;
      best = i;
    }
  });
  return best;
}
