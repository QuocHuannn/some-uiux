/** @registry part-of="agent-board" */
import type { ReactNode } from "react";
import type { Actor, AgentSnapshot, Approval, Span, Task } from "@/lib/some-uiux/types";

/** A card a person owns. Agent work shows as cards too, but only these come back from onCardsChange. */
export interface KanbanCard {
  id: string;
  title: string;
  /** Column id. */
  column: string;
  /** Short key shown above the title, e.g. "PRC-12". */
  key?: string;
  /** Person id (see KanbanPerson, or an actor of the run). Without one the card is Unassigned. */
  assignee?: string;
  tags?: string[];
  /** Due label, e.g. "Fri". */
  due?: string;
  checklist?: { done: number; total: number };
  description?: string;
}

export interface KanbanPerson {
  id: string;
  name: string;
  /** Overrides the glyph in the avatar. */
  icon?: ReactNode;
}

export interface KanbanColumn {
  id: string;
  title: string;
  /** Dot colour (any CSS colour). */
  color?: string;
  /** Nothing can be dropped here and it has no Add card (agent work lands in it on its own). */
  locked?: boolean;
}

export type GroupBy = "status" | "assignee";

export const COLUMN_COLORS = {
    running: "#0ea5e9",
  review: "#f59e0b",
  done: "#10b981",
  failed: "#ef4444",
} as const;

export const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: "queued", title: "Queued" },
  { id: "running", title: "Running", color: COLUMN_COLORS.running, locked: true },
  { id: "review", title: "Needs review", color: COLUMN_COLORS.review },
  { id: "done", title: "Done", color: COLUMN_COLORS.done },
];

export const FAILED_COLUMN: KanbanColumn = { id: "failed", title: "Failed", color: COLUMN_COLORS.failed };

export type AgentStatus = "running" | "review" | "done" | "failed";

/** One agent task, with what the board needs around it. */
export interface AgentItem {
  kind: "agent";
  id: string;
  task?: Task;
  approval?: Approval;
  actor?: Actor;
  status: AgentStatus;
  /** Column id the card sits in (failed tasks sit in done unless there is a failed column). */
  column: string;
  title: string;
  /** Epoch ms for ordering: when it ended, or started. */
  at: number;
}

export interface OwnItem {
  kind: "own";
  id: string;
  card: KanbanCard;
  column: string;
}

export type BoardItem = AgentItem | OwnItem;

/** Steps of a task: the calls its agent made while it ran. */
export function taskSpans(snap: AgentSnapshot, task: Task): Span[] {
  const to = task.endedAt ?? Number.POSITIVE_INFINITY;
  return snap.spans.filter((s) => s.from === task.actor && s.startedAt >= task.startedAt - 50 && s.startedAt <= to + 50);
}

export interface BuildOptions {
  failedColumn: boolean;
  maxDone: number;
}

/** The run's tasks and approvals as board cards, in the order they show in their column. */
export function agentItems(snap: AgentSnapshot, { failedColumn, maxDone }: BuildOptions): AgentItem[] {
  const actor = (id: string) => snap.actors.find((a) => a.id === id);
  const pendingFor = (taskId: string) => snap.approvals.find((a) => a.task === taskId && !a.decision);
  const items: AgentItem[] = [];
  const claimed = new Set<string>();
  for (const task of snap.tasks) {
    const approval = pendingFor(task.id);
    if (approval) claimed.add(approval.id);
    let status: AgentStatus;
    if (!task.outcome) status = approval ? "review" : "running";
    else status = task.outcome === "failure" ? "failed" : "done";
    items.push({ kind: "agent", id: `task:${task.id}`, task, approval, actor: actor(task.actor), status, column: status === "failed" && !failedColumn ? "done" : status, title: task.title, at: task.endedAt ?? task.startedAt });
  }
  // A request with no task of its own is a card too.
  for (const a of snap.approvals) {
    if (a.decision || claimed.has(a.id) || (a.task && snap.tasks.some((t) => t.id === a.task))) continue;
    items.push({ kind: "agent", id: `approval:${a.id}`, approval: a, actor: actor(a.actor), status: "review", column: "review", title: a.title, at: a.requestedAt });
  }
  const done = items.filter((i) => i.status === "done" || i.status === "failed").sort((a, b) => b.at - a.at);
  const keep = new Set(done.slice(0, Math.max(0, maxDone)).map((i) => i.id));
  const rank = (i: AgentItem) => (i.status === "done" || i.status === "failed" ? 0 : 1);
  return items.filter((i) => rank(i) === 1 || keep.has(i.id)).sort((a, b) => (a.status === "done" || a.status === "failed" ? b.at - a.at : a.at - b.at));
}

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function formatAgo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Progress of a running task from its expected duration, held under 95%. Undefined: indeterminate. */
export function progressOf(task: Task, expected: number | ((t: Task) => number) | undefined, now: number): number | undefined {
  const total = typeof expected === "function" ? expected(task) : expected;
  if (!total || total <= 0) return undefined;
  return Math.min(0.95, Math.max(0, (now - task.startedAt) / total));
}

/** "3 agents working · 1 needs you · $0.54". */
export function defaultSummary(items: AgentItem[], snap: AgentSnapshot): string {
  const working = items.filter((i) => i.status === "running").length;
  const needs = items.filter((i) => i.status === "review").length;
  const spend = snap.actors.reduce((n, a) => n + (a.spend ?? 0), 0);
  const parts: string[] = [];
  if (working) parts.push(`${plural(working, "agent")} working`);
  if (needs) parts.push(`${needs} needs you`);
  if (spend > 0) parts.push(`$${spend.toFixed(2)}`);
  return parts.join(" · ");
}

let seq = 0;
export const newCardId = () => `card-${Date.now().toString(36)}-${(seq++).toString(36)}`;
