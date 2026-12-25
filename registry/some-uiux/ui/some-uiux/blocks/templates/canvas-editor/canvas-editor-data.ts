/** @registry part-of="template-canvas-editor" */
/**
 * Canvas editor: the document model and the pure parts (snapping, history, layer edits). No React, no DOM.
 * Coordinates are artboard pixels; layers are stored back to front, the order they paint in.
 */

export type LayerKind = "text" | "shape";
/** Paint comes from theme tokens, so the poster follows light and dark like the rest of the kit. */
export type Paint = "none" | "foreground" | "background" | "muted" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";
export type TextAlign = "start" | "center" | "end";
export type Weight = 400 | 600 | 800;

export interface Layer {
  id: string;
  name: string;
  kind: LayerKind;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: Paint;
  /** Corner radius in artboard px; half the short side or more draws a pill or a circle. */
  radius: number;
  /** 0 to 100. */
  opacity: number;
  hidden: boolean;
  locked: boolean;
  /** Text layers only. */
  text?: string;
  size?: number;
  weight?: Weight;
  color?: Paint;
  align?: TextAlign;
}

export interface Artboard {
  name: string;
  w: number;
  h: number;
}

// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/canvas-editor/page.tsx @ a934e92.

export const ARTBOARD: Artboard = { name: "Lantern walk flyer", w: 1080, h: 1350 };

export const PAINTS: { value: Paint; label: string }[] = [
  { value: "foreground", label: "Ink" },
  { value: "background", label: "Paper" },
  { value: "muted", label: "Mist" },
  { value: "chart-1", label: "Chart 1" },
  { value: "chart-3", label: "Chart 3" },
  { value: "chart-4", label: "Chart 4" },
  { value: "chart-5", label: "Chart 5" },
];

export const paintCss = (p: Paint | undefined) => (!p || p === "none" ? "transparent" : `var(--${p})`);
export const paintLabel = (p: Paint | undefined) => (!p || p === "none" ? "None" : (PAINTS.find((x) => x.value === p)?.label ?? p));

/** A made-up flyer for an evening lantern walk, back to front. */
export const LAYERS: Layer[] = [
  { id: "paper", name: "Paper", kind: "shape", x: 0, y: 0, w: 1080, h: 1350, fill: "muted", radius: 0, opacity: 100, hidden: false, locked: true },
  { id: "moon", name: "Moon", kind: "shape", x: 690, y: 150, w: 250, h: 250, fill: "chart-4", radius: 125, opacity: 100, hidden: false, locked: false },
  { id: "ridge", name: "Ridge", kind: "shape", x: -120, y: 930, w: 1320, h: 560, fill: "chart-3", radius: 300, opacity: 90, hidden: false, locked: false },
  { id: "title", name: "Title", kind: "text", x: 90, y: 430, w: 900, h: 300, fill: "none", radius: 0, opacity: 100, hidden: false, locked: false, text: "Lantern walk by the canal", size: 118, weight: 800, color: "foreground", align: "start" },
  { id: "when", name: "Date and time", kind: "text", x: 90, y: 300, w: 560, h: 64, fill: "none", radius: 0, opacity: 100, hidden: false, locked: false, text: "Sat 7 Feb · from 19:30", size: 44, weight: 600, color: "foreground", align: "start" },
  { id: "where", name: "Meeting point", kind: "text", x: 90, y: 770, w: 640, h: 90, fill: "none", radius: 0, opacity: 100, hidden: false, locked: false, text: "Meet at the old lock bridge. Bring a jar, we bring the candles.", size: 36, weight: 400, color: "foreground", align: "start" },
  { id: "tag", name: "Free tag", kind: "text", x: 780, y: 1110, w: 210, h: 120, fill: "chart-5", radius: 60, opacity: 100, hidden: false, locked: false, text: "Free", size: 52, weight: 800, color: "background", align: "center" },
];

export const MIN_SIZE = 16;
export const round = (v: number) => Math.round(v);

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Which edges a handle moves: -1 the start edge, 1 the end edge, 0 neither. */
export interface Edges {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export const HANDLES: { id: string; edges: Edges; label: string }[] = [
  { id: "nw", edges: { x: -1, y: -1 }, label: "top left" },
  { id: "n", edges: { x: 0, y: -1 }, label: "top" },
  { id: "ne", edges: { x: 1, y: -1 }, label: "top right" },
  { id: "e", edges: { x: 1, y: 0 }, label: "right" },
  { id: "se", edges: { x: 1, y: 1 }, label: "bottom right" },
  { id: "s", edges: { x: 0, y: 1 }, label: "bottom" },
  { id: "sw", edges: { x: -1, y: 1 }, label: "bottom left" },
  { id: "w", edges: { x: -1, y: 0 }, label: "left" },
];

export interface Guides {
  x: number[];
  y: number[];
}

/** Lines a moving box may snap to: the artboard's edges and centre, and those of every other visible layer. */
export function snapTargets(layers: Layer[], skip: string, board: Artboard): Guides {
  const x = [0, board.w / 2, board.w];
  const y = [0, board.h / 2, board.h];
  for (const l of layers) {
    if (l.id === skip || l.hidden) continue;
    x.push(l.x, l.x + l.w / 2, l.x + l.w);
    y.push(l.y, l.y + l.h / 2, l.y + l.h);
  }
  return { x, y };
}

/** The smallest shift (within `within`) that puts one of `points` on one of `targets`, and the line it lands on. */
function nearest(points: number[], targets: number[], within: number): { shift: number; at: number | null } {
  let best = { shift: 0, at: null as number | null, d: within + 1 };
  for (const p of points) {
    for (const t of targets) {
      const d = Math.abs(t - p);
      if (d <= within && d < best.d) best = { shift: t - p, at: t, d };
    }
  }
  return { shift: best.shift, at: best.at };
}

/** Moves `box` by (dx, dy), snapping its edges or centre to `targets` within `within` px. */
export function snapMove(box: Box, dx: number, dy: number, targets: Guides, within: number): { box: Box; guides: Guides } {
  const x = box.x + dx;
  const y = box.y + dy;
  const sx = nearest([x, x + box.w / 2, x + box.w], targets.x, within);
  const sy = nearest([y, y + box.h / 2, y + box.h], targets.y, within);
  return {
    box: { ...box, x: round(x + sx.shift), y: round(y + sy.shift) },
    guides: { x: sx.at === null ? [] : [sx.at], y: sy.at === null ? [] : [sy.at] },
  };
}

/** Resizes `box` by moving the `edges` a handle owns by (dx, dy); only the moving edges snap. Never smaller than MIN_SIZE. */
export function snapResize(box: Box, edges: Edges, dx: number, dy: number, targets: Guides, within: number): { box: Box; guides: Guides } {
  let { x, y, w, h } = box;
  const guides: Guides = { x: [], y: [] };
  if (edges.x === 1) {
    const s = nearest([x + w + dx], targets.x, within);
    w = Math.max(MIN_SIZE, w + dx + s.shift);
    if (s.at !== null && x + w === s.at) guides.x.push(s.at);
  } else if (edges.x === -1) {
    const s = nearest([x + dx], targets.x, within);
    const nx = Math.min(x + w - MIN_SIZE, x + dx + s.shift);
    w = x + w - nx;
    x = nx;
    if (s.at !== null && x === s.at) guides.x.push(s.at);
  }
  if (edges.y === 1) {
    const s = nearest([y + h + dy], targets.y, within);
    h = Math.max(MIN_SIZE, h + dy + s.shift);
    if (s.at !== null && y + h === s.at) guides.y.push(s.at);
  } else if (edges.y === -1) {
    const s = nearest([y + dy], targets.y, within);
    const ny = Math.min(y + h - MIN_SIZE, y + dy + s.shift);
    h = y + h - ny;
    y = ny;
    if (s.at !== null && y === s.at) guides.y.push(s.at);
  }
  return { box: { x: round(x), y: round(y), w: round(w), h: round(h) }, guides };
}

/** A layer index moved one step toward the front (+1) or the back (-1); the same array when it cannot move. */
export function restack(layers: Layer[], id: string, step: 1 | -1): Layer[] {
  const i = layers.findIndex((l) => l.id === id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= layers.length) return layers;
  const next = layers.slice();
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/** A copy of the layer, offset so it is visible, placed just in front of the original. */
export function duplicate(layers: Layer[], id: string, newId: string): Layer[] {
  const i = layers.findIndex((l) => l.id === id);
  const src = layers[i];
  if (!src) return layers;
  const copy: Layer = { ...src, id: newId, name: `${src.name} copy`, x: src.x + 24, y: src.y + 24, locked: false, hidden: false };
  const next = layers.slice();
  next.splice(i + 1, 0, copy);
  return next;
}

/** The layer to select after `id` goes away: the one now in its place in the rail (front to back), else the one before. */
export function neighbourAfterRemoval(layers: Layer[], id: string): string | null {
  const i = layers.findIndex((l) => l.id === id);
  if (i < 0) return null;
  return layers[i - 1]?.id ?? layers[i + 1]?.id ?? null;
}

/** Undo history: a stack of whole documents. `key` merges consecutive edits of one field into one step. */
export interface History {
  past: Layer[][];
  present: Layer[];
  future: Layer[][];
  key: string | null;
  /** What the last step did, for the undo and redo labels. */
  labels: string[];
  futureLabels: string[];
}

export const HISTORY_LIMIT = 100;

export function historyOf(layers: Layer[]): History {
  return { past: [], present: layers, future: [], key: null, labels: [], futureLabels: [] };
}

export function record(h: History, next: Layer[], label: string, key: string | null = null): History {
  if (next === h.present) return h;
  if (key !== null && key === h.key) return { ...h, present: next, future: [], futureLabels: [] };
  return {
    past: [...h.past, h.present].slice(-HISTORY_LIMIT),
    labels: [...h.labels, label].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    futureLabels: [],
    key,
  };
}

export function undo(h: History): History {
  const prev = h.past[h.past.length - 1];
  if (!prev) return h;
  return {
    past: h.past.slice(0, -1),
    labels: h.labels.slice(0, -1),
    present: prev,
    future: [h.present, ...h.future],
    futureLabels: [h.labels[h.labels.length - 1] ?? "", ...h.futureLabels],
    key: null,
  };
}

export function redo(h: History): History {
  const next = h.future[0];
  if (!next) return h;
  return {
    past: [...h.past, h.present],
    labels: [...h.labels, h.futureLabels[0] ?? ""],
    present: next,
    future: h.future.slice(1),
    futureLabels: h.futureLabels.slice(1),
    key: null,
  };
}

/** Ends a merge run, so the next edit of the same field is its own step. */
export const settle = (h: History): History => (h.key === null ? h : { ...h, key: null });

export function patchLayer(layers: Layer[], id: string, patch: Partial<Layer>): Layer[] {
  return layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
}

export const kindLabel = (k: LayerKind) => (k === "text" ? "Text" : "Shape");
