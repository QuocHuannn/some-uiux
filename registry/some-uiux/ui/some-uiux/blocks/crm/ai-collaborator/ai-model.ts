/**
 * The contract between a board and an AI: what a planner receives and returns, what the run reports, and the
 * pure helpers that turn a board into text for a model. No React here.
 */
import { latexText } from "./whiteboard/math";
import { boxOf, byId, isConnector, isEndRef, isQuestion, textOf, type BoardDoc, type BoardObject, type BoardOp, type Box, type ConnectorEnd } from "./whiteboard/whiteboard-model";
import type { WhiteboardHandle } from "./whiteboard/whiteboard";

export type AiActionId = "ask" | "extend" | "cluster" | "summarise" | "tidy" | "explain" | "reveal" | "answer" | "hint" | "steps";
export type AiChoreography = "quick" | "tools";

export interface Point {
  x: number;
  y: number;
}

/** One move of the AI: what it says, where its cursor goes, and the edits to apply there. */
export interface AiStep {
  /** Shown beside the cursor and in the run bar: "adding notes". */
  say?: string;
  /** Where the cursor goes: a board point or an object id. Default: the first object the ops touch. */
  at?: Point | string;
  ops: BoardOp[];
  /** Pause after the step, ms. Default 140. */
  pace?: number;
}

export interface AiPlanContext {
  action: AiActionId;
  /** What the person typed (ask). */
  prompt: string;
  /** Selected object ids. */
  selection: string[];
  doc: BoardDoc;
  /** The part of the board in view, when the board can tell. */
  view?: Box;
  signal: AbortSignal;
}

export type AiPlanResult = AiStep[] | AiStep | AsyncIterable<AiStep> | void;
/** Your async call: returns steps, or an async stream of steps (an async generator is one). */
export type AiPlanner = (ctx: AiPlanContext) => AiPlanResult | Promise<AiPlanResult>;

/** What the AI edits. `handleBoard` makes one from a Whiteboard handle. */
export interface AiBoard {
  getDoc(): BoardDoc;
  apply(ops: BoardOp[], opts: { groupId: string; author?: string; record?: boolean }): { applied: BoardOp[]; touched: string[] };
  undoGroup(group: string): void;
  getView?(): Box | undefined;
  getSelection?(): string[];
  reveal?(box: Box): void;
  fit?(): void;
}

/** Connects the AI to a Whiteboard: `handleBoard(() => ref.current, () => doc)`. */
export function handleBoard(getHandle: () => WhiteboardHandle | null | undefined, getDoc: () => BoardDoc): AiBoard {
  return {
    getDoc: () => getHandle()?.getDoc() ?? getDoc(),
    apply: (ops, opts) => {
      const h = getHandle();
      if (!h) return { applied: [], touched: [] };
      return h.apply(ops, opts);
    },
    undoGroup: (g) => getHandle()?.undoGroup(g),
    getView: () => getHandle()?.getView(),
    getSelection: () => getHandle()?.getSelection() ?? [],
    reveal: (b) => getHandle()?.reveal(b),
    fit: () => getHandle()?.fit(),
  };
}

export type AiTool = "select" | "note" | "rect" | "ellipse" | "diamond" | "text" | "frame" | "connector" | "math" | "image" | "pen";

export interface AiCursorState {
  visible: boolean;
  /** Board coordinates of the pointer tip. */
  x: number;
  y: number;
  /** How long the move to here takes, ms. */
  ms: number;
  /** What the cursor is doing, in a few words. */
  status?: string;
  tool?: AiTool;
  /** A caret while text types. */
  caret?: boolean;
  /** The outline of a frame, shape or note being dragged out. */
  outline?: { box: Box; grow: boolean; ms: number };
  /** A connector being dragged from one object to another. */
  line?: { a: Point; b: Point; grow: boolean; ms: number };
  /** A formula or image that is rendering. */
  placeholder?: { box: Box; kind: "math" | "image" };
}

export const IDLE_CURSOR: AiCursorState = { visible: false, x: 0, y: 0, ms: 0 };

export type AiRunStatus = "idle" | "running" | "done" | "stopped" | "error";

export interface AiRunState {
  status: AiRunStatus;
  action?: AiActionId;
  /** What the AI is doing now. */
  say?: string;
  added: number;
  changed: number;
  error?: string;
}

export const IDLE_RUN: AiRunState = { status: "idle", added: 0, changed: 0 };

export interface BoardContextOptions {
  format?: "outline" | "json";
  /** Ids to mark as selected. */
  selection?: string[];
  /** Only what is in this box of the board. */
  viewport?: Box;
  /** Cut each text to this many characters. Default 400. */
  maxText?: number;
}

const clip = (s: string, n: number) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, Math.max(0, n - 1))}…` : one;
};

const kindOf = (o: BoardObject) => (isQuestion(o) ? "question" : o.type === "shape" ? o.shape : o.type);

/**
 * The board as text for a model. `outline`: frames as sections, bullets with ids, connections as `A -> B`, relations
 * instead of coordinates. `json`: a compact graph. The same board always gives the same string (objects keep their
 * z order, nothing time or random based), so a prompt that starts with it can be cached.
 */
export function boardToContext(doc: BoardDoc, opts: BoardContextOptions = {}): string {
  const max = opts.maxText ?? 400;
  const selected = new Set(opts.selection ?? []);
  const map = byId(doc);
  const view = opts.viewport;
  const visible = (o: BoardObject) => {
    if (!view) return true;
    const b = boxOf(o, map);
    return b.x < view.x + view.w && view.x < b.x + b.w && b.y < view.y + view.h && view.y < b.y + b.h;
  };
  const objects = doc.objects.filter((o) => !isConnector(o) && visible(o));
  const shown = new Set(objects.map((o) => o.id));
  const links = doc.objects.filter(isConnector).filter((c) => {
    const ends = [c.from, c.to].filter(isEndRef);
    return ends.length > 0 && ends.every((e) => shown.has(e.id));
  });
  const text = (o: BoardObject) => clip(o.type === "math" ? latexText(o.src) : textOf(o), max);
  const name = (id: string) => {
    const o = map.get(id);
    const t = o ? text(o) : "";
    return t ? `"${clip(t, 40)}" [${id}]` : `[${id}]`;
  };
  const end = (e: ConnectorEnd) => (isEndRef(e) ? name(e.id) : `(${Math.round(e.x)}, ${Math.round(e.y)})`);

  if (opts.format === "json") {
    const nodes = objects.map((o) => {
      const n: Record<string, unknown> = { id: o.id, type: kindOf(o) };
      const t = text(o);
      if (t) n.text = t;
      if (o.type === "note" && o.color) n.color = o.color;
      if (o.frameId && shown.has(o.frameId)) n.frame = o.frameId;
      if (o.ai) n.ai = true;
      if (selected.has(o.id)) n.selected = true;
      return n;
    });
    const edges = links.map((c) => {
      const e: Record<string, unknown> = { from: isEndRef(c.from) ? c.from.id : null, to: isEndRef(c.to) ? c.to.id : null };
      if (c.label) e.label = c.label;
      return e;
    });
    return JSON.stringify({ objects: nodes, links: edges });
  }

  const line = (o: BoardObject) => `- [${o.id}] ${kindOf(o)}${text(o) ? `: ${text(o)}` : ""}${o.ai ? " (AI)" : ""}${selected.has(o.id) ? " (selected)" : ""}`;
  const out: string[] = [];
  const frames = objects.filter((o) => o.type === "frame");
  for (const f of frames) {
    out.push(`## ${textOf(f) ? clip(textOf(f), max) : "Frame"} [${f.id}]${selected.has(f.id) ? " (selected)" : ""}`);
    for (const o of objects) if (o.frameId === f.id && o.type !== "frame") out.push(line(o));
    out.push("");
  }
  const loose = objects.filter((o) => o.type !== "frame" && !(o.frameId && frames.some((f) => f.id === o.frameId)));
  if (loose.length) {
    out.push("## Board");
    for (const o of loose) out.push(line(o));
    out.push("");
  }
  if (links.length) {
    out.push("## Connections");
    for (const c of links) out.push(`- ${end(c.from)} -> ${end(c.to)}${c.label ? ` (${clip(c.label, 40)})` : ""}`);
    out.push("");
  }
  if (!out.length) return "The board is empty.";
  return out.join("\n").trimEnd();
}
