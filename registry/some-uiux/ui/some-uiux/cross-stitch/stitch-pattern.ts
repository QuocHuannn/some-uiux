/** @registry part-of="cross-stitch" */
/** What is sewn: a pattern as the page gives it, the chart made from it, and the order the stitches are sewn in. */
import { stitchText, TEXT_ROWS } from "./stitch-letters";

/** A colour, or a colour with a name to read out. Any CSS colour. */
export type StitchThread = string | { color: string; name?: string };

/** Rows of text, one letter for each stitch. A letter that is not in `threads` is bare cloth. */
export interface StitchRows {
  rows: readonly string[];
  /** Sewn in this order. */
  threads: Readonly<Record<string, StitchThread>>;
}

/** A flat list of colours, row by row, null for bare cloth: what Pixel Editor gives. */
export interface StitchPixels {
  pixels: readonly (string | null)[];
  cols: number;
  /** Names to read out, by colour. */
  names?: Readonly<Record<string, string>>;
}

export type StitchPattern = StitchRows | StitchPixels;

export interface Chart {
  cols: number;
  rows: number;
  /** Thread of each cell, row by row; -1 for bare cloth. */
  cells: Int16Array;
  threads: { color: string; name: string }[];
}

/** The most stitches on a side. A larger pattern is cut off there. */
export const MAX_SIDE = 300;

const isPixels = (p: StitchPattern): p is StitchPixels => "pixels" in p;

/** Everything in a pattern that matters, as one string: an equal pattern in a new object is the same pattern. */
export function patternKey(p: StitchPattern): string {
  return isPixels(p) ? `${p.cols}|${p.pixels.join(",")}|${JSON.stringify(p.names ?? "")}` : `${p.rows.join("\n")}|${JSON.stringify(p.threads)}`;
}

export function makeChart(pattern: StitchPattern, text = "", textColor?: string, minCols = 0): Chart {
  const threads: Chart["threads"] = [];
  const indexOf = new Map<string, number>();
  const thread = (key: string, color: string, name?: string) => {
    let i = indexOf.get(key);
    if (i === undefined) {
      i = threads.length;
      threads.push({ color, name: name ?? color });
      indexOf.set(key, i);
    }
    return i;
  };

  let picture: number[][];
  if (isPixels(pattern)) {
    const { pixels, names } = pattern;
    const cols = Math.max(1, Math.floor(pattern.cols) || 1);
    picture = Array.from({ length: Math.ceil(pixels.length / cols) }, (_, y) =>
      Array.from({ length: cols }, (_, x) => {
        const c = pixels[y * cols + x];
        return c ? thread(c, c, names?.[c]) : -1;
      }),
    );
  } else {
    for (const [key, t] of Object.entries(pattern.threads)) thread(key, typeof t === "string" ? t : t.color, typeof t === "string" ? undefined : t.name);
    picture = pattern.rows.map((r) => Array.from(r, (k) => indexOf.get(k) ?? -1));
  }

  const words = text.trim() ? stitchText(text) : null;
  if (words) {
    // The name of a thread of the pattern, or a colour of its own.
    const at = textColor === undefined ? (threads.length ? 0 : thread("text", "#26323f")) : (indexOf.get(textColor) ?? thread(textColor, textColor));
    const wide = words[0]?.length ?? 0;
    if (picture.length) picture.push([]);
    for (const row of words) picture.push(Array.from({ length: wide }, (_, x) => (row[x] === "x" ? at : -1)));
  }

  const lines = words ? words.length : 0;
  const wides = picture.map((r) => r.length);
  const pictureWide = Math.max(0, ...wides.slice(0, wides.length - lines));
  const cols = Math.min(MAX_SIDE, Math.max(1, Math.floor(minCols) || 0, ...wides));
  const rows = Math.min(MAX_SIDE, Math.max(1, picture.length));
  const cells = new Int16Array(cols * rows).fill(-1);
  for (let y = 0; y < rows; y++) {
    const row = picture[y] ?? [];
    const from = Math.floor((cols - (y < picture.length - lines ? pictureWide : row.length)) / 2);
    for (let x = 0; x < row.length; x++) {
      const at = x + from;
      if (at >= 0 && at < cols) cells[y * cols + at] = row[x] ?? -1;
    }
  }
  return { cols, rows, cells, threads };
}

export { TEXT_ROWS };

/** A half stitch is `cell * 2` for the leg below and `cell * 2 + 1` for the one over it. */
export type HalfStitch = number;

/**
 * The order of sewing, as people do it: one colour at a time, a run of stitches in a row at a time, the lower halves on
 * the way out and the upper halves on the way back.
 */
export function sewingOrder({ cols, rows, cells, threads }: Chart): Int32Array {
  const runs: number[][][] = threads.map(() => []);
  for (let y = 0; y < rows; y++) {
    let run: number[] = [];
    let of = -1;
    for (let x = 0; x <= cols; x++) {
      const c = x < cols ? (cells[y * cols + x] ?? -1) : -1;
      if (c !== of) {
        if (of >= 0) runs[of]?.push(run);
        run = [];
        of = c;
      }
      if (c >= 0) run.push(y * cols + x);
    }
  }
  const out: HalfStitch[] = [];
  for (const list of runs) {
    for (const run of list) {
      for (const c of run) out.push(c * 2);
      for (let k = run.length - 1; k >= 0; k--) out.push((run[k] ?? 0) * 2 + 1);
    }
  }
  return Int32Array.from(out);
}

/** The top left corner of an empty spot of `w` by `h` cells in the cloth, as near the bottom right as there is; null for none. */
export function freeSpot({ cols, rows, cells }: Chart, margin: number, w: number, h: number): { x: number; y: number } | null {
  const W = cols + margin * 2;
  const H = rows + margin * 2;
  // A running sum, so any box is counted with four reads.
  const sum = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const cx = x - margin;
      const cy = y - margin;
      const full = cx >= 0 && cy >= 0 && cx < cols && cy < rows && (cells[cy * cols + cx] ?? -1) >= 0 ? 1 : 0;
      sum[(y + 1) * (W + 1) + x + 1] = full + (sum[y * (W + 1) + x + 1] ?? 0) + (sum[(y + 1) * (W + 1) + x] ?? 0) - (sum[y * (W + 1) + x] ?? 0);
    }
  }
  let best: { x: number; y: number } | null = null;
  let far = Infinity;
  for (let y = 1; y + h < H; y++) {
    for (let x = 1; x + w < W; x++) {
      const n = (sum[(y + h) * (W + 1) + x + w] ?? 0) - (sum[y * (W + 1) + x + w] ?? 0) - (sum[(y + h) * (W + 1) + x] ?? 0) + (sum[y * (W + 1) + x] ?? 0);
      const d = (W - x - w) ** 2 + (H - y - h) ** 2;
      if (n === 0 && d < far) {
        far = d;
        best = { x: x - margin, y: y - margin };
      }
    }
  }
  return best;
}
