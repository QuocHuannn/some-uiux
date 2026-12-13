/** Pure parts of the agent tree: the node shape, building a tree from a run, subtree maths, clocks. No React. */
import type { Actor, ActorState, AgentSnapshot } from "@/lib/some-uiux/types";
import { rootAgent } from "@/lib/some-uiux/status";

export interface AgentTreeTask {
  id: string;
  title: string;
  state?: ActorState;
}

export interface AgentTreeNode {
  id: string;
  name: string;
  role?: string;
  /** Model name, e.g. "Atlas Max 5"; the card gets the provider logo from it. */
  model?: string;
  state?: ActorState;
  /** The approval question of a waiting agent, or the failure of a failed one. */
  activity?: string;
  /** What it is doing now. */
  task?: string;
  /** Tool names: they show as logos in front of the task. */
  tools?: string[];
  /** Epoch ms. */
  startedAt?: number;
  endedAt?: number;
  /** Money spent by this agent alone. */
  cost?: number;
  tasks?: AgentTreeTask[];
  /** Tokens in the context window now; with `contextLimit`, a bar on the card and a meter in the list. */
  context?: number;
  /** The context window's size in tokens. */
  contextLimit?: number;
  /** Tokens used in all (for the details panel). */
  tokens?: number;
  /** A person stopped it for now; Resume brings it back. Shown as "Paused" over a running state. */
  paused?: boolean;
  children?: AgentTreeNode[];
}

/** Work passed from one agent to another. A new id plays once: a dot travels the connectors and the receiver answers. */
export interface AgentTreeHandoff {
  id: string;
  /** Agent ids. */
  from: string;
  to: string;
  /** Epoch ms. */
  at?: number;
  summary?: string;
}

/** The context share 0..1 of an agent, or null without both numbers. */
export function contextShare(n: AgentTreeNode): number | null {
  if (n.context === undefined || !n.contextLimit) return null;
  return Math.max(0, Math.min(1, n.context / n.contextLimit));
}

/** "94k", "1.2M". */
export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(Math.round(n));
}

/** The ids from `id` up to the root: [id, parent, …, root]. Empty when `id` is not in the tree. */
export function pathToRoot(root: AgentTreeNode, id: string): string[] {
  if (root.id === id) return [id];
  for (const c of root.children ?? []) {
    const p = pathToRoot(c, id);
    if (p.length) return [...p, root.id];
  }
  return [];
}

/** The route of a handoff through the tree: up from the sender to the agent both descend from, then down to the receiver. */
export function handoffRoute(root: AgentTreeNode, from: string, to: string): string[] {
  const up = pathToRoot(root, from);
  const down = pathToRoot(root, to);
  if (!up.length || !down.length) return [];
  const shared = up.find((id) => down.includes(id));
  if (!shared) return [];
  return [...up.slice(0, up.indexOf(shared) + 1), ...down.slice(0, down.indexOf(shared)).reverse()];
}

export const stateOf = (n: AgentTreeNode): ActorState => n.state ?? "idle";

export function subtreeCost(n: AgentTreeNode): number {
  return (n.cost ?? 0) + (n.children ?? []).reduce((s, c) => s + subtreeCost(c), 0);
}

export function flatten(n: AgentTreeNode, out: AgentTreeNode[] = []): AgentTreeNode[] {
  out.push(n);
  for (const c of n.children ?? []) flatten(c, out);
  return out;
}

export const descendants = (n: AgentTreeNode) => flatten(n).length - 1;

/** Every agent of the branch is finished (a leaf that is finished counts). */
export const allFinished = (n: AgentTreeNode): boolean => stateOf(n) === "finished" && (n.children ?? []).every(allFinished);

/** "9s", then "1:05", then "1:02:03". */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function clockOf(n: AgentTreeNode, now: number): string | null {
  if (n.startedAt === undefined) return null;
  const live = stateOf(n) === "busy" || stateOf(n) === "blocked" || stateOf(n) === "idle";
  return formatClock((n.endedAt ?? (live ? now : n.startedAt)) - n.startedAt);
}

/** The agent tree of a run: the root agent on top, every other agent under the agent that sent it its first span. */
export function treeFromRun(snap: AgentSnapshot): AgentTreeNode | null {
  const root = rootAgent(snap.actors);
  if (!root) return null;
  const agents = snap.actors.filter((a) => a.type === "agent");
  const parent = new Map<string, string>();
  const spans = [...snap.spans].sort((a, b) => a.startedAt - b.startedAt);
  for (const a of agents) {
    if (a.id === root.id) continue;
    const first = spans.find((s) => s.to === a.id && agents.some((x) => x.id === s.from) && s.from !== a.id);
    parent.set(a.id, first?.from ?? root.id);
  }
  const byId = new Map<string, Actor>(snap.actors.map((a) => [a.id, a]));
  const build = (a: Actor): AgentTreeNode => {
    const mine = snap.tasks.filter((t) => t.actor === a.id);
    const open = mine.filter((t) => !t.outcome);
    const asks = snap.approvals.filter((x) => x.actor === a.id && !x.decision);
    const failed = [...snap.spans].reverse().find((s) => s.from === a.id && s.outcome === "failure");
    const tools = [...new Set(snap.spans.filter((s) => s.from === a.id).map((s) => byId.get(s.to)).filter((t): t is Actor => !!t && t.type === "tool").map((t) => t.label))];
    const times = [...mine.map((t) => t.startedAt), ...snap.spans.filter((s) => s.from === a.id || s.to === a.id).map((s) => s.startedAt)];
    const state: ActorState = a.state ?? (asks.length ? "blocked" : open.length ? "busy" : mine.length ? "finished" : "idle");
    const ended = state === "finished" || state === "failed" ? Math.max(0, ...mine.map((t) => t.endedAt ?? 0)) || undefined : undefined;
    return {
      id: a.id,
      name: a.label,
      role: a.description,
      model: a.model,
      state,
      task: open[open.length - 1]?.title ?? a.activity,
      activity: state === "blocked" ? (asks[0]?.title ?? a.activity) : state === "failed" ? (failed?.error ?? failed?.summary ?? a.activity) : undefined,
      tools,
      startedAt: times.length ? Math.min(...times) : undefined,
      endedAt: ended,
      cost: a.spend,
      tasks: mine.map((t) => ({ id: t.id, title: t.title, state: t.outcome === "failure" ? "failed" : t.outcome ? "finished" : "busy" })),
      children: agents.filter((x) => parent.get(x.id) === a.id).map(build),
    };
  };
  return build(root);
}
