// The drawing model of Pixel Editor and its exports. A drawing is a flat list of colours, row by row, null for empty.

export type Pixels = readonly (string | null)[];

/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/pixel-brush-canvas at dae24ee. */

export const emptyPixels = (cols: number, rows: number): Pixels => new Array<string | null>(cols * rows).fill(null);

/**
 * Reads a drawing from rows of text, one letter for each cell: `readPixels(["..r.", ".rr."], { r: "#e5484d" })`.
 * Letters that are not in the key are empty.
 */
export function readPixels(rows: readonly string[], key: Readonly<Record<string, string>>): Pixels {
  const cols = Math.max(0, ...rows.map((r) => r.length));
  return rows.flatMap((r) => Array.from({ length: cols }, (_, x) => key[r[x] ?? ""] ?? null));
}

/** Fits a drawing to a new size, keeping its top left corner. */
export function fitPixels(pixels: Pixels, cols: number, rows: number, from = cols): Pixels {
  if (pixels.length === cols * rows && from === cols) return pixels;
  return Array.from({ length: cols * rows }, (_, i) => {
    const [x, y] = [i % cols, Math.floor(i / cols)];
    return x < from ? (pixels[y * from + x] ?? null) : null;
  });
}

/** The cells between two cells, both included (Bresenham), so a fast stroke has no gaps. */
export function lineCells(a: number, b: number, cols: number): number[] {
  let [x, y] = [a % cols, Math.floor(a / cols)];
  const [bx, by] = [b % cols, Math.floor(b / cols)];
  const [dx, dy] = [Math.abs(bx - x), -Math.abs(by - y)];
  const [sx, sy] = [x < bx ? 1 : -1, y < by ? 1 : -1];
  const out: number[] = [];
  for (let err = dx + dy; ; ) {
    out.push(y * cols + x);
    if (x === bx && y === by) return out;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/** The cells of one colour that touch `start` edge to edge, nearest first. */
export function floodCells(pixels: Pixels, start: number, cols: number): number[] {
  const color = pixels[start];
  const seen = new Set([start]);
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]!;
    const x = i % cols;
    for (const n of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, i - cols, i + cols]) {
      if (n < 0 || n >= pixels.length || seen.has(n) || pixels[n] !== color) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return queue;
}

/** The same cell on the other half of the drawing. */
export const mirrored = (i: number, cols: number) => i - (i % cols) + cols - 1 - (i % cols);

/** Paints a drawing one canvas pixel to a cell; scale it up with `image-rendering: pixelated`. */
export function paintPixels(canvas: HTMLCanvasElement, pixels: Pixels, cols: number, rows: number) {
  if (canvas.width !== cols) canvas.width = cols;
  if (canvas.height !== rows) canvas.height = rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, cols, rows);
  pixels.forEach((c, i) => {
    if (!c) return;
    ctx.fillStyle = c;
    ctx.fillRect(i % cols, Math.floor(i / cols), 1, 1);
  });
}

/** The drawing as an SVG, neighbours of one colour in a row joined into one rectangle. Sharp at any size. */
export function pixelsToSvg(pixels: Pixels, cols: number): string {
  const rows = Math.ceil(pixels.length / cols);
  let out = "";
  for (let i = 0; i < pixels.length; ) {
    const c = pixels[i];
    let n = 1;
    while ((i + n) % cols && i + n < pixels.length && pixels[i + n] === c) n++;
    if (c) out += `<rect x="${i % cols}" y="${Math.floor(i / cols)}" width="${n}" height="1" fill="${c.replace(/[<>"&]/g, "")}"/>`;
    i += n;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges">${out}</svg>`;
}

/** The drawing as a PNG data URL, `scale` screen pixels to a cell. Browser only. */
export function pixelsToPng(pixels: Pixels, cols: number, scale = 16): string {
  const rows = Math.ceil(pixels.length / cols);
  const canvas = document.createElement("canvas");
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  pixels.forEach((c, i) => {
    if (!c) return;
    ctx.fillStyle = c;
    ctx.fillRect((i % cols) * scale, Math.floor(i / cols) * scale, scale, scale);
  });
  return canvas.toDataURL("image/png");
}
