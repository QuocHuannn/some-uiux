/** @registry part-of="ai-whiteboard" */
/** The whiteboard document and the one function behind every change. Pure: no React, no DOM. */

export type NoteColor = "yellow" | "green" | "blue" | "pink" | "violet" | "gray";
export type ShapeKind = "rect" | "ellipse" | "diamond";
export type Side = "t" | "r" | "b" | "l";
/** A connector end: stuck to an object (optionally at a side), or floating at a point. */
export type ConnectorEnd = { id: string; side?: Side } | { x: number; y: number };

export interface BoardObjectBase {
  id: string;
  type: string;
  /** Position. A frame child's is relative to its frame. */
  x: number;
  y: number;
  /** Who made it ("user", "ai", an agent name...). */
  author?: string;
  /** Made by an AI and not yet edited or kept by a person. */
  ai?: boolean;
  locked?: boolean;
  frameId?: string;
}
export interface Sized extends BoardObjectBase {
  w: number;
  h: number;
}
export interface Note extends Sized {
  type: "note";
  text: string;
  color: NoteColor;
}
export interface Shape extends Sized {
  type: "shape";
  shape: ShapeKind;
  text: string;
}
export interface TextBox extends Sized {
  type: "text";
  text: string;
  fontSize?: number;
  align?: "left" | "center" | "right";
}
export interface Pen extends Sized {
  type: "pen";
  /** Points relative to the box. */
  points: [number, number][];
}
export interface ImageObject extends Sized {
  type: "image";
  src: string;
  alt?: string;
}
export interface Frame extends Sized {
  type: "frame";
  title: string;
}
export interface Connector extends BoardObjectBase {
  type: "connector";
  from: ConnectorEnd;
  to: ConnectorEnd;
  label?: string;
}

/** Add a type to the document with `declare module "./whiteboard-model" { interface BoardObjectMap { mine: Mine } }`. */
export interface BoardObjectMap {
  note: Note;
  shape: Shape;
  text: TextBox;
  pen: Pen;
  image: ImageObject;
  frame: Frame;
  connector: Connector;
}
export type BoardObject = BoardObjectMap[keyof BoardObjectMap];
export interface BoardDoc {
  /** Array order is the z order, first at the back. */
  objects: BoardObject[];
}

export type Op =
  | { op: "add"; object: BoardObject; index?: number }
  | { op: "update"; id: string; patch: Record<string, unknown> }
  | { op: "remove"; id: string }
  | { op: "move"; id: string; x: number; y: number }
  | { op: "reorder"; id: string; to: "front" | "back" | "forward" | "backward" | number }
  | { op: "reparent"; id: string; frameId: string | null };

export interface ApplyOptions {
  author?: string;
  groupId?: string;
}
export interface ApplyResult {
  doc: BoardDoc;
  applied: Op[];
  /** Ops that undo `applied` exactly, in the order to run them. */
  inverse: Op[];
  rejected: { op: Op; reason: string }[];
  touched: string[];
}
export interface ChangeMeta {
  author: string;
  group: string;
  ops: Op[];
  inverse: Op[];
  touched: string[];
}

const isSized = (o: BoardObject): o is BoardObject & Sized => "w" in o && "h" in o;
export const byId = (doc: BoardDoc, id: string) => doc.objects.find((o) => o.id === id);

/** Absolute position of an object (a frame child is stored relative to its frame). */
export function absPos(doc: BoardDoc, o: BoardObject): { x: number; y: number } {
  const f = o.frameId ? byId(doc, o.frameId) : undefined;
  return f ? { x: o.x + f.x, y: o.y + f.y } : { x: o.x, y: o.y };
}

/** Absolute box of a sized object, or null for a connector. */
export function boxOf(doc: BoardDoc, o: BoardObject): { x: number; y: number; w: number; h: number } | null {
  // A connector lies between its ends, whatever size it was made with.
  if (!isSized(o) || o.type === "connector") return null;
  return { ...absPos(doc, o), w: o.w, h: o.h };
}

/** The point on a side of an object's box, or its centre when no side is given. */
export function sidePoint(box: { x: number; y: number; w: number; h: number }, side?: Side) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return side === "t" ? { x: cx, y: box.y } : side === "b" ? { x: cx, y: box.y + box.h } : side === "l" ? { x: box.x, y: cy } : side === "r" ? { x: box.x + box.w, y: cy } : { x: cx, y: cy };
}

/** The side of `from` that faces `toward`. */
export function facing(box: { x: number; y: number; w: number; h: number }, toward: { x: number; y: number }): Side {
  const dx = toward.x - (box.x + box.w / 2);
  const dy = toward.y - (box.y + box.h / 2);
  return Math.abs(dx) * box.h > Math.abs(dy) * box.w ? (dx > 0 ? "r" : "l") : dy > 0 ? "b" : "t";
}

const STUB = 24;
const OUT: Record<Side, [number, number]> = { t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0] };

/** An orthogonal route for a connector: start, a stub, the bend or middle, a stub, end. Null while an end is missing. */
export function routeConnector(doc: BoardDoc, c: Connector): { points: { x: number; y: number }[]; mid: { x: number; y: number } } | null {
  const end = (e: ConnectorEnd, other: ConnectorEnd) => {
    if (!("id" in e)) return { p: { x: e.x, y: e.y }, side: undefined as Side | undefined };
    const o = byId(doc, e.id);
    const b = o && boxOf(doc, o);
    if (!b) return null;
    const oo = "id" in other ? byId(doc, other.id) : undefined;
    const ob = oo && boxOf(doc, oo);
    const toward = "id" in other ? (ob ? { x: ob.x + ob.w / 2, y: ob.y + ob.h / 2 } : { x: b.x, y: b.y }) : other;
    const side = e.side ?? facing(b, toward);
    return { p: sidePoint(b, side), side };
  };
  const a = end(c.from, c.to);
  const b = end(c.to, c.from);
  if (!a || !b) return null;
  const stub = (e: { p: { x: number; y: number }; side?: Side }) => (e.side ? { x: e.p.x + OUT[e.side][0] * STUB, y: e.p.y + OUT[e.side][1] * STUB } : e.p);
  const sa = stub(a);
  const sb = stub(b);
  const horiz = (s?: Side) => s === "l" || s === "r";
  let mid: { x: number; y: number };
  const pts = [a.p, sa];
  if (horiz(a.side) === horiz(b.side)) {
    mid = horiz(a.side) ? { x: (sa.x + sb.x) / 2, y: (sa.y + sb.y) / 2 } : { x: (sa.x + sb.x) / 2, y: (sa.y + sb.y) / 2 };
    const straight = horiz(a.side) ? Math.abs(sa.y - sb.y) < 0.5 : Math.abs(sa.x - sb.x) < 0.5;
    if (straight) pts.push(mid);
    else if (horiz(a.side)) pts.push({ x: mid.x, y: sa.y }, { x: mid.x, y: sb.y });
    else pts.push({ x: sa.x, y: mid.y }, { x: sb.x, y: mid.y });
  } else {
    mid = horiz(a.side) ? { x: sb.x, y: sa.y } : { x: sa.x, y: sb.y };
    pts.push(mid);
  }
  pts.push(sb, b.p);
  return { points: pts, mid };
}

/** Where a polyline is halfway along its length. */
export function polylineMid(points: { x: number; y: number }[]) {
  const len = points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0);
  let left = len / 2;
  for (let i = 1; i < points.length; i++) {
    const seg = Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
    if (left <= seg && seg > 0) {
      const t = left / seg;
      return { x: points[i - 1]!.x + (points[i]!.x - points[i - 1]!.x) * t, y: points[i - 1]!.y + (points[i]!.y - points[i - 1]!.y) * t };
    }
    left -= seg;
  }
  return points[points.length - 1]!;
}

/** Ids that go with `id` when it is removed: a frame's children and connectors stuck to anything removed. */
function dependents(doc: BoardDoc, id: string): string[] {
  const gone = new Set([id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const o of doc.objects) {
      if (gone.has(o.id)) continue;
      const stuck = o.type === "connector" && (["from", "to"] as const).some((k) => { const e = (o as Connector)[k]; return "id" in e && gone.has(e.id); });
      if ((o.frameId && gone.has(o.frameId)) || stuck) {
        gone.add(o.id);
        grew = true;
      }
    }
  }
  return doc.objects.filter((o) => gone.has(o.id)).map((o) => o.id);
}

/**
 * Apply ops to a document. Pure: returns the new doc, the ops that were applied, their exact inverse (run in order to undo),
 * any rejected op with its reason and the touched ids. Locked objects refuse edits. An edit by anyone but an AI clears the
 * AI mark on what it touches.
 */
export function applyOps(doc: BoardDoc, ops: Op[], opts: ApplyOptions = {}): ApplyResult {
  const author = opts.author ?? "user";
  const fromAi = author !== "user";
  let objects = doc.objects.slice();
  const applied: Op[] = [];
  const inverse: Op[] = [];
  const rejected: ApplyResult["rejected"] = [];
  const touched = new Set<string>();
  const find = (id: string) => objects.findIndex((o) => o.id === id);
  const reject = (op: Op, reason: string) => rejected.push({ op, reason });
  const done = (op: Op, undo: Op[], ...ids: string[]) => {
    applied.push(op);
    inverse.unshift(...undo);
    ids.forEach((i) => touched.add(i));
  };

  for (const op of ops) {
    if (op.op === "add") {
      if (find(op.object.id) >= 0) {
        reject(op, "id exists");
        continue;
      }
      const object = { ...op.object, author: op.object.author ?? author, ai: op.object.ai ?? fromAi } as BoardObject;
      const index = op.index ?? objects.length;
      objects.splice(index, 0, object);
      done({ ...op, object, index }, [{ op: "remove", id: object.id }], object.id);
      continue;
    }
    const i = find(op.id);
    const o = objects[i];
    if (!o) {
      reject(op, "no such object");
      continue;
    }
    if (o.locked && !(op.op === "update" && op.patch.locked === false)) {
      reject(op, "locked");
      continue;
    }
    if (op.op === "update") {
      const patch = fromAi || "ai" in op.patch ? op.patch : { ...op.patch, ai: false };
      const before: Record<string, unknown> = {};
      for (const k of Object.keys(patch)) before[k] = (o as unknown as Record<string, unknown>)[k];
      objects[i] = { ...o, ...patch } as BoardObject;
      done({ ...op, patch }, [{ op: "update", id: o.id, patch: before }], o.id);
    } else if (op.op === "move") {
      objects[i] = { ...o, x: op.x, y: op.y, ...(fromAi ? {} : { ai: false }) } as BoardObject;
      done(op, [{ op: "move", id: o.id, x: o.x, y: o.y }, ...(o.ai && !fromAi ? [{ op: "update", id: o.id, patch: { ai: true } } as Op] : [])], o.id);
    } else if (op.op === "remove") {
      const ids = dependents({ objects }, o.id);
      const undo: Op[] = [];
      for (const id of ids) {
        const at = find(id);
        undo.unshift({ op: "add", object: objects[at]!, index: at });
        objects.splice(at, 1);
      }
      applied.push(op);
      inverse.unshift(...undo);
      ids.forEach((d) => touched.add(d));
    } else if (op.op === "reorder") {
      const to = op.to === "front" ? objects.length - 1 : op.to === "back" ? 0 : op.to === "forward" ? Math.min(objects.length - 1, i + 1) : op.to === "backward" ? Math.max(0, i - 1) : Math.max(0, Math.min(objects.length - 1, op.to));
      if (to === i) continue;
      objects.splice(i, 1);
      objects.splice(to, 0, o);
      done(op, [{ op: "reorder", id: o.id, to: i }], o.id);
    } else if (op.op === "reparent") {
      const frame = op.frameId ? objects.find((f) => f.id === op.frameId && f.type === "frame") : undefined;
      if (op.frameId && !frame) {
        reject(op, "no such frame");
        continue;
      }
      if ((o.frameId ?? null) === op.frameId) continue;
      // Keep the object where it is on screen: convert to the new frame's space.
      const a = absPos({ objects }, o);
      const next = { ...o, x: a.x - (frame?.x ?? 0), y: a.y - (frame?.y ?? 0) } as BoardObject;
      if (frame) next.frameId = frame.id;
      else delete next.frameId;
      objects[i] = next;
      done(op, [{ op: "update", id: o.id, patch: { frameId: o.frameId, x: o.x, y: o.y } }], o.id);
    }
  }
  objects = objects.map((o) => (o.frameId === undefined && "frameId" in o ? ({ ...o, frameId: undefined } as BoardObject) : o));
  return { doc: { objects }, applied, inverse, rejected, touched: [...touched] };
}

let counter = 0;
/** A short unique id for a new object. */
export const newId = (prefix = "o") => `${prefix}-${Date.now().toString(36).slice(-3)}${(counter++).toString(36)}`;
