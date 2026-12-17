/** @registry part-of="ai-mascot" */
import type { MascotStatus } from "./ai-mascot-poses";

/**
 * The pixel character: a slime on a 16 by 16 grid, drawn as three paths (body, face, marks) of whole cells. It steps
 * on a fixed 90ms clock. A status change closes the eyes for two steps on the old body, then opens them on the new one,
 * so a change never cuts. Every frame is a pure function of the status, the step since it began and the running step.
 */

export const PIXEL_GRID = 16;
export const PIXEL_STEP_MS = 90;

type Cells = [number, number][];
export interface PixelFrame {
  body: Cells;
  /** The bottom row of the body, drawn darker for a little volume. */
  under: Cells;
  shade: Cells;
  face: Cells;
  mark: Cells;
}

/** Row widths of the body from the top row down, all even so the slime stays centred on the grid. */
const SHAPES = {
  rest: [6, 10, 12, 12, 12, 12, 12],
  squash: [8, 12, 14, 14, 14, 14],
  stretch: [4, 8, 10, 10, 10, 10, 10, 10],
  melt: [8, 12, 14, 16, 16],
} as const;
type Shape = keyof typeof SHAPES;

type Eyes = "open" | "shut" | "wide" | "happy" | "squint";

const FLOOR = 13;
const C = PIXEL_GRID / 2;

function bodyCells(shape: Shape, lift: number, dx: number): { cells: Cells; top: number; width: number } {
  const rows = SHAPES[shape];
  const top = FLOOR - rows.length + 1 - lift;
  const cells: Cells = [];
  rows.forEach((w, i) => {
    for (let x = C - w / 2; x < C + w / 2; x++) cells.push([x + dx, top + i]);
  });
  return { cells, top, width: rows[rows.length - 1]! };
}

/** Two eyes, three cells apart, `gx`/`gy` cells of gaze. */
function eyeCells(kind: Eyes, top: number, dx: number, gx: number, gy: number): Cells {
  const y = top + 2 + gy;
  const out: Cells = [];
  for (const side of [-1, 1] as const) {
    const x = C + (side < 0 ? -3 : 2) + dx + gx;
    switch (kind) {
      case "open":
        out.push([x, y], [x, y + 1]);
        break;
      case "shut":
        out.push([x, y + 1]);
        break;
      case "wide":
        out.push([x, y], [x, y + 1], [x + (side < 0 ? -1 : 1), y], [x + (side < 0 ? -1 : 1), y + 1]);
        break;
      case "happy":
        out.push([x - 1, y + 1], [x, y], [x + 1, y + 1]);
        break;
      case "squint":
        // > on the left, < on the right.
        if (side < 0) out.push([x - 1, y], [x, y + 1], [x - 1, y + 2]);
        else out.push([x + 1, y], [x, y + 1], [x + 1, y + 2]);
        break;
    }
  }
  return out;
}

const hashStep = (n: number) => {
  let h = Math.imul(n + 3, 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
};

/** Whether idle blinks on this running step: two steps shut roughly every 4 to 6 seconds. */
function blinking(step: number): boolean {
  const cycle = Math.floor(step / 56);
  const at = cycle * 56 + Math.floor(hashStep(cycle) * 44);
  return step >= at && step < at + 2;
}

interface Parts {
  shape: Shape;
  lift: number;
  dx: number;
  eyes: Eyes;
  gx: number;
  gy: number;
  mark: Cells;
}

/** The parts of a status at `f` steps after it began, `step` on the running clock. `still` is the reduced-motion pose. */
function partsFor(status: MascotStatus, f: number, step: number, still: boolean): Parts {
  const p: Parts = { shape: "rest", lift: 0, dx: 0, eyes: "open", gx: 0, gy: 0, mark: [] };
  switch (status) {
    case "idle": {
      if (still) return p;
      const beat = step % 14;
      if (beat === 6 || beat === 7) p.shape = "squash";
      // A glance to one side for a moment every few seconds.
      const g = step % 64;
      if (g >= 40 && g < 48) p.gx = hashStep(Math.floor(step / 64)) < 0.5 ? -1 : 1;
      if (blinking(step)) p.eyes = "shut";
      return p;
    }
    case "listening": {
      p.shape = "stretch";
      p.eyes = "wide";
      // Sound bars at both sides rise and fall like a level meter.
      const heights = still ? [2, 3] : [[1, 2], [2, 3], [3, 2], [2, 1], [3, 3], [1, 2]][Math.floor(f / 2) % 6]!;
      heights.forEach((h, i) => {
        const x = i === 0 ? 1 : 14;
        for (let k = 0; k < h; k++) p.mark.push([x, 9 - k]);
      });
      return p;
    }
    case "thinking": {
      p.gx = 1;
      p.gy = -1;
      if (!still && step % 16 >= 12) p.lift = 1;
      // Three dots appear one by one above the head, hold, then clear.
      const n = still ? 3 : [0, 1, 2, 3, 3, 3][Math.floor(f / 4) % 6]!;
      const dots: Cells = [[10, 4], [12, 2], [14, 0]];
      p.mark = dots.slice(0, n);
      return p;
    }
    case "writing": {
      // The line grows one cell a step under the slime, holds, then clears; the eyes follow its end.
      const u = still ? 7 : f % 18;
      const len = Math.min(u, 11);
      for (let x = 2; x < 2 + len; x++) p.mark.push([x, 15]);
      p.gy = 1;
      p.gx = len < 4 ? -1 : len < 8 ? 0 : 1;
      if (!still && f % 4 < 2) p.dx = 1;
      return p;
    }
    case "done": {
      p.eyes = "happy";
      const u = still ? 20 : f % 26;
      const lifts = [0, 1, 2, 3, 3, 2, 1, 0];
      if (u < lifts.length) p.lift = lifts[u]!;
      else if (u === lifts.length) p.shape = "squash";
      // A twinkle top right: a dot, then a plus.
      const big = still || Math.floor(f / 3) % 2 === 0;
      p.mark = big ? [[13, 1], [12, 2], [13, 2], [14, 2], [13, 3]] : [[13, 2]];
      return p;
    }
    case "error": {
      p.shape = "melt";
      p.eyes = "squint";
      if (!still && f < 6) p.dx = [1, -1, 1, -1, 1, 0][f]!;
      // An exclamation mark that flashes twice, then stays.
      const on = still || f >= 8 || f % 4 < 2;
      if (on) p.mark = [[13, 2], [13, 3], [13, 4], [13, 6]];
      return p;
    }
  }
}

/**
 * The frame on screen. `prev` is the status being left and `f` the steps since the change: steps 0 and 1 keep the old
 * body with the eyes shut, step 2 shows the new body still shut, then the new status plays.
 */
export function pixelFrame(status: MascotStatus, prev: MascotStatus | null, f: number, step: number, still: boolean): PixelFrame {
  let parts: Parts;
  if (!still && prev && prev !== status && f < 3) {
    parts = { ...partsFor(f < 2 ? prev : status, f < 2 ? 99 : 0, step, false), eyes: "shut", gx: 0, gy: 0, mark: [] };
  } else parts = partsFor(status, f, step, still);
  const body = bodyCells(parts.shape, parts.lift, parts.dx);
  // A shadow on the floor row that shrinks while the body is in the air.
  const shadowW = Math.max(4, body.width - 2 - parts.lift * 2);
  const shade: Cells = [];
  for (let x = C - shadowW / 2; x < C + shadowW / 2; x++) shade.push([x, FLOOR + 1]);
  const bottom = Math.max(...body.cells.map(([, y]) => y));
  return { body: body.cells, under: body.cells.filter(([, y]) => y === bottom), shade, face: eyeCells(parts.eyes, body.top, parts.dx, parts.gx, parts.gy), mark: parts.mark };
}

/** Cells as one path of unit squares. */
export function cellsPath(cells: Cells): string {
  let d = "";
  for (const [x, y] of cells) d += `M${x} ${y}h1v1h-1z`;
  return d;
}
