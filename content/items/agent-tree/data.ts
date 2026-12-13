import type { AgentTreeHandoff, AgentTreeNode } from "@/components/ui/some-uiux/agent-tree/tree-utils";

const S = 1000;
const MIN = 60 * S;

/** The finished-looking pricing run used by the static examples; `now` is fixed so the clocks never move. */
export const NOW = Date.UTC(2026, 10, 24, 12, 0, 0);

export const staticTree = (): AgentTreeNode => ({
  id: "lead", context: 94000, contextLimit: 200_000, tokens: 150400,
  name: "Orchestrator",
  model: "Atlas Max 5",
  state: "busy",
  task: "Ship the new pricing page by Friday",
  tools: ["Pagebook", "Forge", "Huddle"],
  startedAt: NOW - 20 * MIN,
  cost: 0.585,
  children: [
    {
      id: "research", context: 120000, contextLimit: 200_000, tokens: 192000,
      name: "Researcher",
      model: "Atlas 5",
      state: "finished",
      task: "Compare pricing across five competitors",
      tools: ["Web search", "Pagebook"],
      startedAt: NOW - 19 * MIN,
      endedAt: NOW - 19 * MIN + 13 * S,
      cost: 0.133,
      children: [
        { id: "scraper", context: 94000, contextLimit: 200_000, tokens: 150400, name: "Scraper", model: "Lumen 2 Flash", state: "finished", task: "Read the pricing pages of Ticketry, Pagebook and three more", tools: ["Browser"], startedAt: NOW - 19 * MIN + 2 * S, endedAt: NOW - 19 * MIN + 7 * S, cost: 0.021 },
        { id: "analyst", context: 50000, contextLimit: 200_000, tokens: 80000, name: "Analyst", model: "Atlas Mini 5", state: "finished", task: "Summarise 120 reviews that mention price", tools: ["Web search", "Pagebook"], startedAt: NOW - 19 * MIN + 3 * S, endedAt: NOW - 19 * MIN + 10 * S, cost: 0.019 },
      ],
    },
    {
      id: "writer", context: 46000, contextLimit: 200_000, tokens: 73600,
      name: "Writer",
      model: "Atlas 5",
      state: "blocked",
      task: "Draft the copy for all three plans",
      activity: "Post the draft to #launch?",
      tools: ["Pagebook", "Canvasly"],
      startedAt: NOW - (19 * MIN + 57 * S) + 0,
      cost: 0.072,
    },
    {
      id: "coder", context: 76000, contextLimit: 200_000, tokens: 121600,
      name: "Coder",
      model: "Nova 5",
      state: "busy",
      task: "Build the page and wire up checkout",
      tools: ["Forge", "Paylane", "Deployhub"],
      startedAt: NOW - (19 * MIN + 56 * S),
      cost: 0.11,
      children: [
        { id: "tester", context: 144000, contextLimit: 200_000, tokens: 230400, name: "Tester", model: "Nova 5 Mini", state: "failed", task: "Write and run the checkout tests", activity: "Checkout test timed out after 30s", tools: ["Forge"], startedAt: NOW - 19 * MIN, endedAt: NOW - 19 * MIN + 3 * S, cost: 0.008 },
        { id: "linter", context: 8000, contextLimit: 200_000, tokens: 12800, name: "Linter", model: "Atlas Mini 5", state: "finished", task: "Check the page for type and lint errors", tools: ["npm"], startedAt: NOW - 19 * MIN, endedAt: NOW - 19 * MIN + 6 * S, cost: 0.006 },
      ],
    },
  ],
});

interface Spec {
  id: string;
  off: number;
  rate: number;
  end?: number;
  endState?: "finished" | "blocked" | "failed";
  /** Context share at the start and how fast it fills, per second. */
  ctx?: [number, number];
}
const SCRIPT: Spec[] = [
  { id: "lead", off: 0, rate: 0.0367 },
  { id: "research", off: 1, rate: 0.0137, end: 18, endState: "finished" },
  { id: "writer", off: 2, rate: 0.007, end: 20, endState: "blocked" },
  { id: "coder", off: 4, rate: 0.012 },
  { id: "scraper", off: 5, rate: 0.005, end: 14, endState: "finished" },
  { id: "analyst", off: 6, rate: 0.0033, end: 16, endState: "finished" },
  { id: "tester", off: 7, rate: 0.0015, end: 24, endState: "failed" },
  { id: "linter", off: 9, rate: 0.0006, end: 22, endState: "finished" },
];

/** The tree `t` seconds into the script that started at epoch `start`: agents join as they are started and finish one by one. */
export function scriptTree(t: number, start: number): AgentTreeNode {
  const base = staticTree();
  const spec = new Map(SCRIPT.map((s) => [s.id, s]));
  const shape = (n: AgentTreeNode): AgentTreeNode | null => {
    const s = spec.get(n.id)!;
    if (t < s.off) return null;
    const ended = s.end !== undefined && t >= s.end;
    const state = ended ? s.endState! : "busy";
    const upto = Math.min(t, s.end ?? t) - s.off;
    return {
      ...n,
      state,
      activity: state === "blocked" || state === "failed" ? n.activity : undefined,
      startedAt: start + s.off * S,
      endedAt: ended && state !== "blocked" ? start + s.end! * S : undefined,
      cost: Math.round(s.rate * upto * 1000) / 1000,
      context: Math.round(200_000 * Math.min(0.97, 0.04 + upto * (s.ctx?.[1] ?? 0.04))),
      tokens: Math.round(200_000 * (0.04 + upto * (s.ctx?.[1] ?? 0.04)) * 1.6),
      children: n.children?.map(shape).filter((c): c is AgentTreeNode => !!c),
    };
  };
  return shape(base)!;
}

/** Work handed between the script's agents, at seconds into the script. */
const HANDOFFS: (AgentTreeHandoff & { t: number })[] = [
  { id: "h-scraper", t: 14, from: "scraper", to: "research", summary: "Scraper's result: read the pricing pages of the five trackers" },
  { id: "h-analyst", t: 16, from: "analyst", to: "research", summary: "Themes from 120 reviews" },
  { id: "h-research", t: 18, from: "research", to: "lead", summary: "Pricing comparison table" },
  { id: "h-writer", t: 19.5, from: "writer", to: "coder", summary: "Copy for all three plans" },
  { id: "h-linter", t: 22, from: "linter", to: "coder", summary: "No type or lint errors" },
];

/** The handoffs that have happened `t` seconds into the script. */
export function scriptHandoffs(t: number, start: number): AgentTreeHandoff[] {
  return HANDOFFS.filter((h) => t >= h.t).map(({ t: at, ...h }) => ({ ...h, at: start + at * S }));
}
