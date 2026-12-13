/**
 * The board document the AI Collaborator works on, and the one pure function that changes it.
 *
 * A board is `{ objects }`; the array order is the z order, first at the back. Every change goes through `applyOps`,
 * which returns the new document, the exact inverse and the touched ids, so a person's drag and a whole AI run undo the
 * same way. No React here: the canvas, the history, the export and `boardToContext` all read these types.
 */

export type NoteColor = "yellow" | "green" | "blue" | "pink" | "violet" | "gray";
export const NOTE_COLORS: NoteColor[] = ["yellow", "green", "blue", "pink", "violet", "gray"];

export type ShapeKind = "rect" | "ellipse" | "diamond";
export type Side = "top" | "right" | "bottom" | "left";

interface Base {
  id: string;
  /** Board units, absolute (a frame child keeps its place on the board). */
  x: number;
  y: number;
  /** Who made it: "human", "ai" or your own name for an agent. */
  author?: string;
  /** Wears the "Made by AI" mark until a person edits or keeps it. */
  ai?: boolean;
  /** The frame it belongs to: it moves with the frame. */
  frameId?: string;
  /** Refuses edits. */
  locked?: boolean;
}
interface Sized extends Base {
  w: number;
  h: number;
}

export interface NoteObject extends Sized {
  type: "note";
  text: string;
  color?: NoteColor;
}
export interface ShapeObject extends Sized {
  type: "shape";
  shape: ShapeKind;
  text?: string;
  /** A filled shape (the decision diamond of a flow chart). */
  fill?: boolean;
}
export interface TextObject extends Sized {
  type: "text";
  text: string;
  /** Font size in board units. Default 14. */
  size?: number;
  /** A question: AskBar offers Explain, Answer, Hint and Steps for it. */
  ask?: boolean;
  /** Draws a card around the text (a question box). */
  boxed?: boolean;
  /** Muted ink, for a caption. */
  muted?: boolean;
}
export interface PenObject extends Sized {
  type: "pen";
  /** Points relative to x, y. */
  points: [number, number][];
}
export interface ImageObject extends Sized {
  type: "image";
  src: string;
  alt?: string;
}
export interface FrameObject extends Sized {
  type: "frame";
  title?: string;
}
export interface MathObject extends Sized {
  type: "math";
  /** LaTeX source. */
  src: string;
  /** Font size in board units. Default 18. */
  size?: number;
}
export type ConnectorEnd = { id: string; side?: Side } | { x: number; y: number };
export interface ConnectorObject extends Base {
  type: "connector";
  from: ConnectorEnd;
  to: ConnectorEnd;
  label?: string;
  /** "elbow" routes with right angles (default), "straight" is one line. */
  route?: "elbow" | "straight";
  /** Arrow head at the end. Default true. */
  arrow?: boolean;
  /** A dashed line (a hint link, a diagram helper). */
  dashed?: boolean;
}

export type BoardObject = NoteObject | ShapeObject | TextObject | PenObject | ImageObject | FrameObject | MathObject | ConnectorObject;
export type SizedObject = Exclude<BoardObject, ConnectorObject>;
export type BoardObjectType = BoardObject["type"];

export interface BoardDoc {
  objects: BoardObject[];
}

export type BoardOp =
  | { op: "add"; object: BoardObject; index?: number }
  | { op: "update"; id: string; patch: Partial<BoardObject> }
  | { op: "remove"; id: string }
  | { op: "move"; id: string; dx: number; dy: number }
  | { op: "reorder"; id: string; index: number }
  | { op: "reparent"; id: string; frameId: string | null };

export interface ApplyOptions {
  author?: string;
  groupId?: string;
}

export interface ApplyResult {
  doc: BoardDoc;
  applied: BoardOp[];
  /** Apply these to get the old document back (already in the order to apply). */
  inverse: BoardOp[];
  rejected?: { op: BoardOp; reason: string };
  touched: string[];
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Viewport {
  x: number;
  y: number;
  k: number;
}

export const EMPTY_DOC: BoardDoc = { objects: [] };

export const isConnector = (o: BoardObject): o is ConnectorObject => o.type === "connector";
export const isSized = (o: BoardObject): o is SizedObject => o.type !== "connector";
export const isEndRef = (e: ConnectorEnd): e is { id: string; side?: Side } => "id" in e;

let seq = 0;
/** A short id that will not collide inside a board: a prefix, a counter and a little randomness. */
export function newId(prefix = "o") {
  seq += 1;
  return `${prefix}-${seq.toString(36)}${Math.random().toString(36).slice(2, 4)}`;
}

/** The text an object carries, if any. */
export function textOf(o: BoardObject): string {
  switch (o.type) {
    case "note":
    case "text":
      return o.text;
    case "shape":
      return o.text ?? "";
    case "frame":
      return o.title ?? "";
    case "math":
      return o.src;
    case "connector":
      return o.label ?? "";
    case "image":
      return o.alt ?? "";
    default:
      return "";
  }
}

/** A question: a text flagged ask, or a text or note that ends with a question mark. */
export function isQuestion(o: BoardObject | undefined): boolean {
  if (!o) return false;
  if (o.type === "text" && o.ask) return true;
  return (o.type === "text" || o.type === "note") && /\?\s*$/.test(o.text);
}

/** Flags a text object as a question. */
export function markQuestion<T extends BoardObject>(q: T): T {
  return q.type === "text" ? ({ ...q, ask: true } as T) : q;
}

export function byId(doc: BoardDoc): Map<string, BoardObject> {
  return new Map(doc.objects.map((o) => [o.id, o]));
}

/** The object's box in board coordinates. Connectors return the box of their path ends. */
export function boxOf(o: BoardObject, map: Map<string, BoardObject>): Box {
  if (isConnector(o)) {
    const a = endPoint(o.from, map, o.to);
    const b = endPoint(o.to, map, o.from);
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
  }
  return { x: o.x, y: o.y, w: o.w, h: o.h };
}

export function unionBox(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function contentBox(doc: BoardDoc, ids?: string[]): Box | null {
  const map = byId(doc);
  const pick = ids ? ids.map((id) => map.get(id)).filter((o): o is BoardObject => !!o) : doc.objects;
  return unionBox(pick.map((o) => boxOf(o, map)));
}

export const overlaps = (a: Box, b: Box, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
export const contains = (outer: Box, inner: Box) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** The middle of one side of a box. */
export function sidePoint(b: Box, side: Side) {
  switch (side) {
    case "top":
      return { x: b.x + b.w / 2, y: b.y };
    case "bottom":
      return { x: b.x + b.w / 2, y: b.y + b.h };
    case "left":
      return { x: b.x, y: b.y + b.h / 2 };
    default:
      return { x: b.x + b.w, y: b.y + b.h / 2 };
  }
}

/** The side of `a` that faces `b` best. */
export function facingSide(a: Box, b: { x: number; y: number }): Side {
  const c = centre(a);
  const dx = (b.x - c.x) / Math.max(1, a.w);
  const dy = (b.y - c.y) / Math.max(1, a.h);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

function endTarget(end: ConnectorEnd, map: Map<string, BoardObject>): Box | { x: number; y: number } | null {
  if (!isEndRef(end)) return end;
  const o = map.get(end.id);
  return o && isSized(o) ? boxOf(o, map) : null;
}

/** The point a connector end sits on, and which side it leaves from. */
export function endAnchor(end: ConnectorEnd, map: Map<string, BoardObject>, other: ConnectorEnd): { x: number; y: number; side?: Side } {
  if (!isEndRef(end)) return { x: end.x, y: end.y };
  const o = map.get(end.id);
  if (!o || !isSized(o)) return { x: 0, y: 0 };
  const box = boxOf(o, map);
  const t = endTarget(other, map);
  const towards = t ? ("w" in t ? centre(t) : t) : centre(box);
  const side = end.side ?? facingSide(box, towards);
  return { ...sidePoint(box, side), side };
}

export function endPoint(end: ConnectorEnd, map: Map<string, BoardObject>, other: ConnectorEnd) {
  const a = endAnchor(end, map, other);
  return { x: a.x, y: a.y };
}

const STUB = 24;
const step = (p: { x: number; y: number }, side: Side | undefined, d: number) =>
  side === "top" ? { x: p.x, y: p.y - d } : side === "bottom" ? { x: p.x, y: p.y + d } : side === "left" ? { x: p.x - d, y: p.y } : side === "right" ? { x: p.x + d, y: p.y } : p;

/**
 * The points of a connector's path. Elbow routes leave each side with a short stub and turn at right angles in
 * between; straight routes are one segment. Deterministic, so the export and the canvas draw the same line.
 */
export function connectorPoints(c: ConnectorObject, map: Map<string, BoardObject>): { x: number; y: number }[] {
  const a = endAnchor(c.from, map, c.to);
  const b = endAnchor(c.to, map, c.from);
  if (c.route === "straight") return [a, b];
  const a1 = step(a, a.side, STUB);
  const b1 = step(b, b.side, STUB);
  const horizontalA = a.side === "left" || a.side === "right";
  const horizontalB = b.side === "left" || b.side === "right";
  let mid: { x: number; y: number }[];
  if (horizontalA && horizontalB) {
    const mx = (a1.x + b1.x) / 2;
    mid = [{ x: mx, y: a1.y }, { x: mx, y: b1.y }];
  } else if (!horizontalA && !horizontalB && a.side && b.side) {
    const my = (a1.y + b1.y) / 2;
    mid = [{ x: a1.x, y: my }, { x: b1.x, y: my }];
  } else if (horizontalA) {
    mid = [{ x: b1.x, y: a1.y }];
  } else {
    mid = [{ x: a1.x, y: b1.y }];
  }
  const pts = [a, ...(a.side ? [a1] : []), ...mid, ...(b.side ? [b1] : []), b];
  // Drop repeated points so the arrow head keeps its direction.
  return pts.filter((p, i) => i === 0 || p.x !== pts[i - 1].x || p.y !== pts[i - 1].y);
}

export const pointsToPath = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${round(p.x)} ${round(p.y)}`).join("");
const round = (n: number) => Math.round(n * 10) / 10;

/** The middle of a polyline by length: where a connector's label sits. */
export function midPoint(pts: { x: number; y: number }[]) {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let half = lens.reduce((s, l) => s + l, 0) / 2;
  for (let i = 0; i < lens.length; i++) {
    if (half <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? half / lens[i] : 0;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t };
    }
    half -= lens[i];
  }
  return pts[0] ?? { x: 0, y: 0 };
}

/** The frames whose box holds this point, innermost (topmost) first. */
export function frameAt(doc: BoardDoc, box: Box, exclude: Set<string>): string | null {
  const map = byId(doc);
  for (let i = doc.objects.length - 1; i >= 0; i--) {
    const o = doc.objects[i];
    if (o.type !== "frame" || exclude.has(o.id)) continue;
    if (contains(boxOf(o, map), { x: box.x + box.w / 2, y: box.y + box.h / 2, w: 0, h: 0 })) return o.id;
  }
  return null;
}

/** Ids of an object and everything inside it (frame children, nested), plus the connectors attached to any of them. */
export function withDependents(doc: BoardDoc, ids: string[]): string[] {
  const out = new Set(ids);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of doc.objects) {
      if (out.has(o.id)) continue;
      const inside = o.frameId && out.has(o.frameId);
      const attached = isConnector(o) && ((isEndRef(o.from) && out.has(o.from.id)) || (isEndRef(o.to) && out.has(o.to.id)));
      if (inside || attached) {
        out.add(o.id);
        grew = true;
      }
    }
  }
  return doc.objects.filter((o) => out.has(o.id)).map((o) => o.id);
}

/**
 * Applies ops in order and returns the new document with the exact inverse. Pure. An op on a locked object, on a
 * missing id or adding a duplicate id is rejected: what came before it is kept and the rest is skipped. An AI author
 * marks what it adds and changes with `ai: true`; any other author clears the mark on what it edits.
 */
export function applyOps(doc: BoardDoc, ops: BoardOp[], opts: ApplyOptions = {}): ApplyResult {
  const author = opts.author ?? "human";
  const byAi = author === "ai";
  let objects = doc.objects.slice();
  const applied: BoardOp[] = [];
  const inverse: BoardOp[] = [];
  const touched = new Set<string>();
  let rejected: ApplyResult["rejected"];
  const indexOf = (id: string) => objects.findIndex((o) => o.id === id);

  for (const op of ops) {
    if (op.op === "add") {
      if (indexOf(op.object.id) >= 0) {
        rejected = { op, reason: `duplicate id ${op.object.id}` };
        break;
      }
      const index = op.index === undefined ? objects.length : Math.max(0, Math.min(objects.length, op.index));
      const object = { ...op.object, author: op.object.author ?? author, ai: op.object.ai ?? byAi } as BoardObject;
      objects.splice(index, 0, object);
      inverse.unshift({ op: "remove", id: object.id });
      touched.add(object.id);
      applied.push(op);
      continue;
    }
    const i = indexOf(op.id);
    if (i < 0) {
      rejected = { op, reason: `no object ${op.id}` };
      break;
    }
    const cur = objects[i];
    if (cur.locked && !(op.op === "update" && op.patch.locked === false)) {
      rejected = { op, reason: `${op.id} is locked` };
      break;
    }
    if (op.op === "update") {
      const mark = byAi ? { ai: true } : "ai" in op.patch ? {} : { ai: false };
      const next = { ...cur, ...op.patch, ...mark, id: cur.id, type: cur.type } as BoardObject;
      const prev: Partial<BoardObject> = {};
      for (const k of Object.keys({ ...op.patch, ...mark }) as (keyof BoardObject)[]) (prev as Record<string, unknown>)[k] = (cur as unknown as Record<string, unknown>)[k];
      objects[i] = next;
      inverse.unshift({ op: "update", id: cur.id, patch: prev });
    } else if (op.op === "move") {
      if (isConnector(cur)) {
        const shift = (e: ConnectorEnd): ConnectorEnd => (isEndRef(e) ? e : { x: e.x + op.dx, y: e.y + op.dy });
        objects[i] = { ...cur, from: shift(cur.from), to: shift(cur.to), ...(byAi ? { ai: true } : {}) };
      } else objects[i] = { ...cur, x: cur.x + op.dx, y: cur.y + op.dy, ...(byAi ? { ai: true } : {}) } as BoardObject;
      inverse.unshift({ op: "move", id: cur.id, dx: -op.dx, dy: -op.dy });
      if (byAi && !cur.ai) inverse.unshift({ op: "update", id: cur.id, patch: { ai: cur.ai ?? false } });
    } else if (op.op === "reorder") {
      objects.splice(i, 1);
      const to = Math.max(0, Math.min(objects.length, op.index));
      objects.splice(to, 0, cur);
      inverse.unshift({ op: "reorder", id: cur.id, index: i });
    } else if (op.op === "reparent") {
      const target = op.frameId ? objects.find((o) => o.id === op.frameId) : undefined;
      if (op.frameId && (!target || target.type !== "frame" || target.id === cur.id)) {
        rejected = { op, reason: `no frame ${op.frameId}` };
        break;
      }
      const next = { ...cur, frameId: op.frameId ?? undefined } as BoardObject;
      if (!op.frameId) delete (next as Base).frameId;
      objects[i] = next;
      inverse.unshift({ op: "reparent", id: cur.id, frameId: cur.frameId ?? null });
    } else if (op.op === "remove") {
      const ids = new Set(withDependents({ objects }, [op.id]));
      const removed = objects.map((o, index) => ({ o, index })).filter(({ o }) => ids.has(o.id));
      objects = objects.filter((o) => !ids.has(o.id));
      // Put them back lowest index first, so every index lands where it was.
      inverse.unshift(...removed.map(({ o, index }): BoardOp => ({ op: "add", object: o, index })));
      for (const r of removed) touched.add(r.o.id);
    }
    touched.add(cur.id);
    applied.push(op);
  }
  return { doc: { objects }, applied, inverse, rejected, touched: [...touched] };
}

/** The viewport that shows a box with padding, never zooming in past `maxK`. */
export function fitBox(box: Box | null, size: { w: number; h: number }, opts: { pad?: number; maxK?: number; minK?: number; inset?: { top?: number; right?: number; bottom?: number; left?: number } } = {}): Viewport {
  const pad = opts.pad ?? 24;
  const ins = { top: 0, right: 0, bottom: 0, left: 0, ...opts.inset };
  const aw = Math.max(40, size.w - ins.left - ins.right);
  const ah = Math.max(40, size.h - ins.top - ins.bottom);
  if (!box || box.w <= 0 || box.h <= 0) return { x: ins.left + aw / 2, y: ins.top + ah / 2, k: 1 };
  const k = Math.max(opts.minK ?? 0.1, Math.min(opts.maxK ?? 1, (aw - pad * 2) / box.w, (ah - pad * 2) / box.h));
  return { x: ins.left + (aw - box.w * k) / 2 - box.x * k, y: ins.top + (ah - box.h * k) / 2 - box.y * k, k };
}

export const toScreen = (v: Viewport, p: { x: number; y: number }) => ({ x: p.x * v.k + v.x, y: p.y * v.k + v.y });
export const toBoard = (v: Viewport, p: { x: number; y: number }) => ({ x: (p.x - v.x) / v.k, y: (p.y - v.y) / v.k });
export const clampZoom = (k: number) => Math.max(0.1, Math.min(4, k));

/** Zooms about a screen point, keeping the board point under it fixed. */
export function zoomAt(v: Viewport, k: number, at: { x: number; y: number }): Viewport {
  const nk = clampZoom(k);
  const b = toBoard(v, at);
  return { x: at.x - b.x * nk, y: at.y - b.y * nk, k: nk };
}

/** The part of the board a viewport shows. */
export function viewBox(v: Viewport, size: { w: number; h: number }): Box {
  return { x: -v.x / v.k, y: -v.y / v.k, w: size.w / v.k, h: size.h / v.k };
}
