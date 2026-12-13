/** @registry part-of="led-matrix" */
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/matrix.tsx @1909af6.
   Frames for the LED matrix: a frame is rows of cells, each 0 (off) to 1 (full). No React, no DOM. */

export type Frame = number[][];

const clamp01 = (v: number) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);

export function emptyFrame(rows: number, cols: number): Frame {
  return Array.from({ length: Math.max(0, rows) }, () => new Array<number>(Math.max(0, cols)).fill(0));
}

function setCell(f: Frame, row: number, col: number, value: number) {
  const r = f[row];
  if (r && col >= 0 && col < r.length) r[col] = Math.max(r[col] ?? 0, clamp01(value));
}

/** `frame` placed in a `rows` × `cols` grid: centred, cropped where it is bigger, values clamped to 0..1. */
export function fitFrame(frame: Frame, rows: number, cols: number, align: "center" | "start" = "center"): Frame {
  const out = emptyFrame(rows, cols);
  const fh = frame.length;
  const fw = frame.reduce((m, r) => Math.max(m, r.length), 0);
  const top = align === "center" ? Math.floor((rows - fh) / 2) : 0;
  const left = align === "center" ? Math.floor((cols - fw) / 2) : 0;
  for (let r = 0; r < fh; r++) {
    const src = frame[r] ?? [];
    for (let c = 0; c < src.length; c++) setCell(out, r + top, c + left, src[c] ?? 0);
  }
  return out;
}

/* ── A 5 × 7 font ── */

const GLYPHS: Record<string, string> = {
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "01110 10001 00001 00110 00001 10001 01110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "01110 10000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00001 01110",
  A: "01110 10001 10001 11111 10001 10001 10001",
  B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01110 10001 10000 10000 10000 10001 01110",
  D: "11100 10010 10001 10001 10001 10010 11100",
  E: "11111 10000 10000 11110 10000 10000 11111",
  F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01110 10001 10000 10111 10001 10001 01111",
  H: "10001 10001 10001 11111 10001 10001 10001",
  I: "01110 00100 00100 00100 00100 00100 01110",
  J: "00111 00010 00010 00010 00010 10010 01100",
  K: "10001 10010 10100 11000 10100 10010 10001",
  L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 10001 11001 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110",
  P: "11110 10001 10001 11110 10000 10000 10000",
  Q: "01110 10001 10001 10001 10101 10010 01101",
  R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100",
  W: "10001 10001 10001 10101 10101 10101 01010",
  X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 10001 01010 00100 00100 00100",
  Z: "11111 00001 00010 00100 01000 10000 11111",
  ".": "00000 00000 00000 00000 00000 01100 01100",
  ",": "00000 00000 00000 00000 01100 00100 01000",
  ":": "00000 01100 01100 00000 01100 01100 00000",
  "!": "00100 00100 00100 00100 00100 00000 00100",
  "?": "01110 10001 00001 00010 00100 00000 00100",
  "-": "00000 00000 00000 11111 00000 00000 00000",
  "+": "00000 00100 00100 11111 00100 00100 00000",
  "%": "11000 11001 00010 00100 01000 10011 00011",
  "/": "00000 00001 00010 00100 01000 10000 00000",
  "'": "00100 00100 01000 00000 00000 00000 00000",
  "°": "01100 10010 10010 01100 00000 00000 00000",
};

const parse = (g: string): Frame => g.split(" ").map((row) => [...row].map((c) => (c === "1" ? 1 : 0)));

/** A 5 × 7 frame for one character (letters are upper-cased). Unknown characters and spaces are blank. */
export function glyph(char: string): Frame {
  const g = GLYPHS[char.toUpperCase()];
  return g ? parse(g) : emptyFrame(7, 5);
}

/** The digits 0 to 9 as 5 × 7 frames. */
export const digits: Frame[] = Array.from({ length: 10 }, (_, i) => glyph(String(i)));

export interface TextFrameOptions {
  /** Blank columns between characters. Default 1. */
  gap?: number;
  /** Every character 5 wide (a clock that does not jiggle). Default false: narrow marks (. : ! ') take only their width. */
  monospace?: boolean;
  /** Width of a space. Default 3. */
  space?: number;
}

/** A line of text as one 7-row frame, as wide as it needs. Characters outside the font are blank. */
export function textFrame(text: string, { gap = 1, monospace = false, space = 3 }: TextFrameOptions = {}): Frame {
  const out: Frame = Array.from({ length: 7 }, () => []);
  [...text].forEach((ch, i) => {
    let g = ch === " " ? emptyFrame(7, monospace ? 5 : space) : glyph(ch);
    if (!monospace && ch !== " ") {
      // Trim blank columns on both sides of narrow marks.
      const used = [0, 1, 2, 3, 4].filter((c) => g.some((row) => row[c]));
      if (used.length) g = g.map((row) => row.slice(used[0], (used[used.length - 1] ?? 4) + 1));
    }
    for (let r = 0; r < 7; r++) out[r]!.push(...(i > 0 ? new Array<number>(gap).fill(0) : []), ...(g[r] ?? []));
  });
  return out;
}

/** Frames that scroll `text` right to left through a `cols`-wide window, from off the right edge until it has left. */
export function marqueeFrames(text: string, cols: number, rows = 7, options?: TextFrameOptions): Frame[] {
  const line = textFrame(text, options);
  const width = line[0]?.length ?? 0;
  const top = Math.floor((rows - 7) / 2);
  const frames: Frame[] = [];
  for (let shift = -cols; shift <= width; shift++) {
    const f = emptyFrame(rows, cols);
    for (let r = 0; r < 7; r++) for (let c = 0; c < cols; c++) setCell(f, r + top, c, line[r]?.[c + shift] ?? 0);
    frames.push(f);
  }
  return frames;
}

/** A level meter: one column per level (0..1), lit from the bottom; the top rows are brightest. */
export function vuFrame(levels: readonly number[], rows: number, cols = levels.length): Frame {
  const f = emptyFrame(rows, cols);
  for (let c = 0; c < Math.min(cols, levels.length); c++) {
    const lit = Math.round(clamp01(levels[c] ?? 0) * rows);
    for (let k = 0; k < lit; k++) {
      const row = rows - 1 - k;
      setCell(f, row, c, row < rows * 0.3 ? 1 : row < rows * 0.6 ? 0.8 : 0.6);
    }
  }
  return f;
}

/* ── Animations (7 × 7) ── */

/** A spinner: eight dots chasing round a ring, 12 frames. */
export const loader: Frame[] = Array.from({ length: 12 }, (_, frame) => {
  const f = emptyFrame(7, 7);
  for (let i = 0; i < 8; i++) {
    const a = (frame / 12) * Math.PI * 2 - (i / 8) * Math.PI * 2;
    setCell(f, Math.round(3 + Math.sin(a) * 2.6), Math.round(3 + Math.cos(a) * 2.6), Math.max(0.15, 1 - i / 7));
  }
  return f;
});

/** A ring that breathes in and out around a lit centre, 16 frames. */
export const pulse: Frame[] = Array.from({ length: 16 }, (_, frame) => {
  const f = emptyFrame(7, 7);
  const k = (Math.sin((frame / 16) * Math.PI * 2) + 1) / 2;
  setCell(f, 3, 3, 1);
  const radius = Math.floor((1 - k) * 3) + 1;
  for (let dy = -radius; dy <= radius; dy++)
    for (let dx = -radius; dx <= radius; dx++) if (Math.abs(Math.hypot(dx, dy) - radius) < 0.7) setCell(f, 3 + dy, 3 + dx, 0.25 + k * 0.5);
  return f;
});

/** A sine wave rolling across, anti-aliased between rows, 24 frames. */
export const wave: Frame[] = Array.from({ length: 24 }, (_, frame) => {
  const f = emptyFrame(7, 7);
  const phase = (frame / 24) * Math.PI * 2;
  for (let c = 0; c < 7; c++) {
    const y = Math.sin(phase + (c / 7) * Math.PI * 2) * 2.5 + 3;
    const row = Math.floor(y);
    const t = y - row;
    setCell(f, row, c, 1 - t);
    setCell(f, row + 1, c, t);
  }
  return f;
});

/** A five-cell snake spiralling in from the corner, one frame per cell of the 7 × 7 grid. */
export const snake: Frame[] = (() => {
  const path: [number, number][] = [];
  let top = 0;
  let left = 0;
  let bottom = 6;
  let right = 6;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) path.push([top, c]);
    for (let r = top + 1; r <= bottom; r++) path.push([r, right]);
    if (top < bottom) for (let c = right - 1; c >= left; c--) path.push([bottom, c]);
    if (left < right) for (let r = bottom - 1; r > top; r--) path.push([r, left]);
    top++;
    left++;
    bottom--;
    right--;
  }
  return path.map((_, frame) => {
    const f = emptyFrame(7, 7);
    for (let i = 0; i < 5; i++) {
      const cell = path[frame - i];
      if (cell) setCell(f, cell[0], cell[1], 1 - i / 5);
    }
    return f;
  });
})();
