/** @registry part-of="node-graph-editor" */
import { reaches } from "../canvas-kit/viewport";

/** A port: a type is any string ("TEXT", "IMAGE"); "ANY" fits everything. */
export interface PortDef {
  id: string;
  label: string;
  type: string;
  required?: boolean;
}

export type WidgetDef =
  | { id: string; kind: "text"; label: string; default?: string; multiline?: boolean; placeholder?: string }
  | { id: string; kind: "number"; label: string; default?: number; min?: number; max?: number; step?: number; slider?: boolean }
  | { id: string; kind: "select"; label: string; default?: string; options: (string | { value: string; label: string })[] }
  | { id: string; kind: "seed"; label: string; default?: number }
  | { id: string; kind: "toggle"; label: string; default?: boolean };

export type ParamValue = string | number | boolean;
export type Params = Record<string, ParamValue>;

/** What a node draws after a run. */
export type PreviewData =
  | { kind: "text"; text: string }
  | { kind: "image"; src?: string; hue?: number; caption?: string }
  | { kind: "audio"; levels: number[] };

export interface PortValue {
  value: unknown;
  preview?: PreviewData;
}
export type Outputs = Record<string, PortValue>;

export interface Job {
  node: GraphNode;
  /** The value arriving at each input port. */
  inputs: Record<string, unknown>;
  params: Params;
  /** Report how far along it is, 0..1. */
  progress: (p: number) => void;
  signal: AbortSignal;
}

export interface NodeTypeDef {
  type: string;
  title: string;
  inputs?: PortDef[];
  outputs?: PortDef[];
  widgets?: WidgetDef[];
  /** Reserves the preview area: what kind of thing the node draws after a run. */
  preview?: { kind: "text" | "image" | "audio" };
  /** Used when the editor has no `run` prop. Return the outputs; throw to fail the node. */
  simulate?: (job: Job) => Outputs | void | Promise<Outputs | void>;
  /** How long the simulated run takes, ms. Default 700. */
  duration?: number;
}

export interface GraphNode {
  id: string;
  type: string;
  x: number;
  y: number;
  title?: string;
  params: Params;
}

export interface GraphEdge {
  id: string;
  from: string;
  fromPort: string;
  to: string;
  toPort: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type RunState = "idle" | "queued" | "running" | "done" | "cached" | "error" | "skipped";

export interface NodeRun {
  state: RunState;
  progress?: number;
  message?: string;
  outputs?: Outputs;
}

export const EMPTY_GRAPH: Graph = { nodes: [], edges: [] };

// Node geometry, in world units.
export const NODE_W = 240;
export const HEAD_H = 36;
export const ROW_H = 24;
export const PORT_PAD = 16;
export const FOOT_H = 28;
export const WIDGET_H = { text: 104, textSingle: 56, number: 56, numberPlain: 56, select: 72, seed: 68, toggle: 32 } as const;
export const PREVIEW_H = 104;

export const widgetHeight = (w: WidgetDef): number => (w.kind === "text" ? (w.multiline === false ? WIDGET_H.textSingle : WIDGET_H.text) : w.kind === "number" ? WIDGET_H.number : WIDGET_H[w.kind]);
export const portRows = (t: NodeTypeDef) => Math.max(t.inputs?.length ?? 0, t.outputs?.length ?? 0);
export const portsH = (t: NodeTypeDef) => (portRows(t) ? portRows(t) * ROW_H + PORT_PAD : 0);

export function nodeHeight(t: NodeTypeDef): number {
  return HEAD_H + portsH(t) + (t.widgets ?? []).reduce((n, w) => n + widgetHeight(w), 0) + (t.preview ? PREVIEW_H : 0) + FOOT_H;
}

/** Where a port dot sits, relative to the node's top-left. */
export function portPos(t: NodeTypeDef, side: "in" | "out", index: number) {
  return { x: side === "in" ? 0 : NODE_W, y: HEAD_H + PORT_PAD / 2 + index * ROW_H + ROW_H / 2 };
}

export const defaultCompatible = (from: string, to: string) => from === to || from === "ANY" || to === "ANY";

/** Colour classes per port type: text colour (the wire and dots take currentColor). Light steps are dark enough for the type labels' text contrast. */
export const DEFAULT_PORT_TYPES: Record<string, string> = {
  TEXT: "text-sky-700 dark:text-sky-400",
  MODEL: "text-neutral-900 dark:text-neutral-100",
  AUDIO: "text-emerald-700 dark:text-emerald-400",
  IMAGE: "text-violet-600 dark:text-violet-400",
  LATENT: "text-amber-700 dark:text-amber-400",
  ANY: "text-muted-foreground",
};

export function defaultParams(t: NodeTypeDef): Params {
  const p: Params = {};
  for (const w of t.widgets ?? []) p[w.id] = w.default ?? (w.kind === "toggle" ? false : w.kind === "number" || w.kind === "seed" ? (w.kind === "number" ? (w.min ?? 0) : 0) : w.kind === "select" ? optionValue(w.options[0]) : "");
  return p;
}
export const optionValue = (o: string | { value: string; label: string } | undefined) => (typeof o === "string" ? o : (o?.value ?? ""));

/** Why `from.fromPort -> to.toPort` is refused, or null when it is fine. */
export function connectProblem(g: Graph, types: Map<string, NodeTypeDef>, from: string, fromPort: string, to: string, toPort: string, compatible = defaultCompatible): string | null {
  const a = g.nodes.find((n) => n.id === from);
  const b = g.nodes.find((n) => n.id === to);
  const ta = a && types.get(a.type);
  const tb = b && types.get(b.type);
  const pa = ta?.outputs?.find((p) => p.id === fromPort);
  const pb = tb?.inputs?.find((p) => p.id === toPort);
  if (!a || !b || !pa || !pb) return "That port is gone.";
  if (from === to) return "A node can't connect to itself.";
  if (g.edges.some((e) => e.from === from && e.fromPort === fromPort && e.to === to && e.toPort === toPort)) return "Already connected.";
  if (!compatible(pa.type, pb.type)) return `${pa.type} doesn't fit ${pb.type}.`;
  if (reaches((id) => g.edges.filter((e) => e.from === id).map((e) => e.to), to, from)) return "That would make a loop.";
  return null;
}

/** Nodes in run order: a node comes after everything that feeds it; ties keep the order of `nodes`. */
export function topoOrder(g: Graph): string[] {
  const done = new Set<string>();
  const order: string[] = [];
  let progress = true;
  while (order.length < g.nodes.length && progress) {
    progress = false;
    for (const n of g.nodes) {
      if (done.has(n.id)) continue;
      if (g.edges.filter((e) => e.to === n.id).every((e) => done.has(e.from))) {
        done.add(n.id);
        order.push(n.id);
        progress = true;
        break;
      }
    }
  }
  return order;
}

export const descendants = (g: Graph, id: string): Set<string> => {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const e of g.edges) if (e.from === cur && !out.has(e.to)) {
      out.add(e.to);
      stack.push(e.to);
    }
  }
  return out;
};

/** A stable text key for what a node ran with: type, params and what came in. */
export function cacheKey(type: string, params: Params, inputs: Record<string, unknown>): string {
  return JSON.stringify([type, params, Object.keys(inputs).sort().map((k) => [k, inputs[k]])]);
}

export const STATE_TEXT: Record<RunState, string> = { idle: "Ready", queued: "Queued", running: "Running", done: "Done", cached: "Cached", error: "Error", skipped: "Skipped" };

/** A small seeded hash to 0..1, so a simulated run is the same every time. */
export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
