/** @registry part-of="workflow-builder" */
import { reaches } from "../canvas-kit/viewport";

export type StepKind = "trigger" | "agent" | "tool" | "condition";
export type Port = "out" | "yes" | "no";

export interface WorkflowNode {
  id: string;
  kind: StepKind;
  title: string;
  x: number;
  y: number;
  /** trigger: type, schedule. agent: model, prompt. tool: tool, args (JSON text). condition: expression. */
  config: Record<string, string>;
}

export interface WorkflowEdge {
  id: string;
  from: string;
  port: Port;
  to: string;
}

export interface Workflow {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

/** One problem: on a step (and a field of it), or on the workflow as a whole. */
export interface Issue {
  node?: string;
  /** The config key or "title" the message belongs next to. */
  field?: string;
  message: string;
}

export const KINDS: StepKind[] = ["trigger", "agent", "tool", "condition"];
export const KIND_LABEL: Record<StepKind, string> = { trigger: "Trigger", agent: "Agent", tool: "Tool", condition: "Condition" };
export const DEFAULT_TITLE: Record<StepKind, string> = { trigger: "New trigger", agent: "New agent", tool: "New tool", condition: "New condition" };
export const DEFAULT_MODELS = ["atlas-5", "atlas-max-5", "atlas-mini-5"];
export const DEFAULT_TOOLS = ["huddle.post", "forge.create_issue", "web.search", "email.send", "db.query"];
export const TRIGGER_TYPES = ["manual", "schedule", "webhook", "event"];

export const NODE_W = 160;
export const NODE_H = 64;

export const EMPTY: Workflow = { nodes: [], edges: [] };

export const portsOf = (kind: StepKind): Port[] => (kind === "condition" ? ["yes", "no"] : ["out"]);

/** Where an output dot sits, relative to the node's top-left (world units). */
export function portOffset(kind: StepKind, port: Port) {
  if (kind === "condition") return { x: NODE_W, y: NODE_H / 2 + (port === "yes" ? -11 : 11) };
  return { x: NODE_W, y: NODE_H / 2 };
}

export const nodeById = (w: Workflow, id: string) => w.nodes.find((n) => n.id === id);
export const edgeFrom = (w: Workflow, id: string, port: Port) => w.edges.find((e) => e.from === id && e.port === port);

export function validate(w: Workflow): Issue[] {
  const issues: Issue[] = [];
  const triggers = w.nodes.filter((n) => n.kind === "trigger");
  if (triggers.length === 0) issues.push({ message: "Add a trigger to start the workflow." });
  triggers.slice(1).forEach((n) => issues.push({ node: n.id, message: "A workflow has one trigger." }));
  for (const n of w.nodes) {
    const c = n.config;
    if (n.kind !== "trigger" && !w.edges.some((e) => e.to === n.id)) issues.push({ node: n.id, message: "Nothing leads to this step." });
    if (n.kind === "condition") {
      if (!c.expression?.trim()) issues.push({ node: n.id, field: "expression", message: "Write the condition to check." });
      for (const p of ["yes", "no"] as const) if (!edgeFrom(w, n.id, p)) issues.push({ node: n.id, message: `Link the ${p.toUpperCase()} branch.` });
    }
    if (n.kind === "agent") {
      if (!c.model) issues.push({ node: n.id, field: "model", message: "Pick a model." });
      if (!c.prompt?.trim()) issues.push({ node: n.id, field: "prompt", message: "Write the instruction for the agent" });
    }
    if (n.kind === "tool") {
      if (!c.tool) issues.push({ node: n.id, field: "tool", message: "Pick a tool." });
      if (c.args?.trim()) {
        try {
          JSON.parse(c.args);
        } catch {
          issues.push({ node: n.id, field: "args", message: "Arguments must be valid JSON." });
        }
      }
    }
  }
  return issues;
}

/** Why the link from `from`'s `port` to `to` is refused, or null when it is fine. */
export function linkProblem(w: Workflow, from: string, port: Port, to: string): string | null {
  const a = nodeById(w, from);
  const b = nodeById(w, to);
  if (!a || !b) return "That step is gone.";
  if (from === to) return "A step can't link to itself.";
  if (b.kind === "trigger") return "Nothing links into a trigger.";
  if (w.edges.some((e) => e.from === from && e.to === to)) return "Those steps are already linked.";
  if (edgeFrom(w, from, port)) return "That output already has a link.";
  if (reaches((id) => w.edges.filter((e) => e.from === id).map((e) => e.to), to, from)) return "That would make a loop";
  return null;
}

export function addEdge(w: Workflow, from: string, port: Port, to: string): Workflow {
  return { ...w, edges: [...w.edges, { id: `e-${from}-${port}-${to}`, from, port, to }] };
}

export function removeNode(w: Workflow, id: string): Workflow {
  return { nodes: w.nodes.filter((n) => n.id !== id), edges: w.edges.filter((e) => e.from !== id && e.to !== id) };
}

let counter = 0;
export function newId(w: Workflow, kind: StepKind) {
  const prefix = { trigger: "t", agent: "a", tool: "x", condition: "c" }[kind];
  let n = w.nodes.filter((x) => x.kind === kind).length + 1;
  let id = `${prefix}-${n}`;
  while (w.nodes.some((x) => x.id === id)) id = `${prefix}-${++n}-${counter++}`;
  return id;
}

export function defaultConfig(kind: StepKind): Record<string, string> {
  if (kind === "trigger") return { type: "manual" };
  if (kind === "condition") return { expression: "" };
  if (kind === "tool") return { tool: "", args: "" };
  return { model: DEFAULT_MODELS[0] ?? "", prompt: "" };
}

/** The subtitle on a node: its one-line summary. */
export function summary(n: WorkflowNode): string {
  const c = n.config;
  if (n.kind === "trigger") return c.type ? c.type.charAt(0).toUpperCase() + c.type.slice(1) : "Pick a type";
  if (n.kind === "agent") return c.model || "Pick a model";
  if (n.kind === "tool") return c.tool || "Pick a tool";
  return c.expression || "Write a condition";
}

/** A free spot to the right of `from` (or the origin), not on top of another step. */
export function spotNextTo(w: Workflow, from?: WorkflowNode): { x: number; y: number } {
  const x = from ? from.x + NODE_W + 20 : 0;
  let y = from ? from.y : 0;
  const hit = () => w.nodes.some((n) => Math.abs(n.x - x) < NODE_W && Math.abs(n.y - y) < NODE_H + 12);
  let guard = 0;
  while (hit() && guard++ < 40) y += NODE_H + 28;
  return { x, y };
}
