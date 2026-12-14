import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";

/**
 * Demo data for the Agent Fleet examples: four main agents (one run each) with nine sub-agents between them,
 * and a small simulation that makes them spend, ask for approval and fail.
 */

type Spec = { actor: Actor; parent?: string; tools?: string[]; task?: string; rate: number };

const A = (id: string, label: string, model: string, spend: number, extra: Partial<Actor> = {}): Actor => ({ id, type: "agent", label, model, spend, state: "busy", ...extra });

const TREES: { root: string; specs: Spec[] }[] = [
  {
    root: "orchestrator",
    specs: [
      { actor: A("orchestrator", "Orchestrator", "Atlas Max 5", 0.32, { root: true, activity: "Planning the pricing report" }), rate: 0.004 },
      { actor: A("researcher", "Researcher", "Lumen 2 Pro", 0.12), parent: "orchestrator", rate: 0.006 },
      { actor: A("writer", "Writer", "Atlas 5", 0.04, { activity: "Draft summary" }), parent: "orchestrator", rate: 0.003 },
      { actor: A("coder", "Coder", "Nova 5", 0.02, { activity: "Build chart" }), parent: "orchestrator", rate: 0.002 },
    ],
  },
  {
    root: "support",
    specs: [
      { actor: A("support", "Support triage", "Atlas Mini 5", 0.05, { root: true, activity: "Watching the support inbox" }), tools: ["Paylane"], rate: 0.002 },
      { actor: A("classifier", "Classifier", "Nova 5 Mini", 0.01, { activity: 'Classify "Refund for a double charge"' }), parent: "support", task: "Classify ticket #4821", rate: 0.001 },
      { actor: A("replier", "Replier", "Atlas 5", 0.03, { activity: "Draft a reply" }), parent: "support", rate: 0.0015 },
    ],
  },
  {
    root: "release",
    specs: [
      { actor: A("release", "Release captain", "Atlas 5", 0.16, { root: true, activity: "Preparing v2.8 release notes" }), tools: ["Ticketry", "Deployhub", "Forge"], rate: 0.002 },
      { actor: A("qa", "QA", "Nova 5", 0.09, { activity: "Run the end-to-end suite" }), parent: "release", tools: ["Deployhub"], task: "End-to-end suite", rate: 0.001 },
      { actor: A("browser", "Browser tester", "Nova 5 Mini", 0.02, { activity: "Run the checkout tests" }), parent: "qa", tools: ["Forge"], rate: 0.0005 },
      { actor: A("visual", "Visual diff", "Nova 5 Mini", 0.03, { activity: "Compare checkout screenshots" }), parent: "browser", rate: 0.001 },
      { actor: A("docs", "Docs writer", "Lumen 2 Pro", 0.03, { activity: "Draft the v2.8 changelog" }), parent: "release", tools: ["Forge"], task: "Changelog", rate: 0.0005 },
    ],
  },
  {
    root: "weekly",
    specs: [{ actor: { id: "weekly", type: "agent", label: "Weekly report", model: "Atlas Max 5", spend: 0, root: true, activity: "Starts Monday 9:00" }, rate: 0 }],
  },
];

const ALL = TREES.flatMap((t) => t.specs);
const toolId = (label: string) => `tool-${label.toLowerCase()}`;

/** One tree's agents and the tools they call. */
function actorsOf(tree: (typeof TREES)[number]): Actor[] {
  const tools = [...new Set(tree.specs.flatMap((s) => s.tools ?? []))];
  return [...tree.specs.map((s) => s.actor), ...tools.map((t): Actor => ({ id: toolId(t), type: "tool", label: t }))];
}

/** Events that build one tree's run: actors, calls between parents and children, tool calls and tasks. */
function setup(tree: (typeof TREES)[number], at: number): AgentEvent[] {
  const ev: AgentEvent[] = [{ type: "reset" }, ...actorsOf(tree).map((actor): AgentEvent => ({ type: "actor", actor }))];
  for (const s of tree.specs) {
    if (s.parent) ev.push({ type: "span.start", id: `call-${s.actor.id}`, from: s.parent, to: s.actor.id, at }, { type: "span.end", id: `call-${s.actor.id}`, at: at + 1 });
    for (const t of s.tools ?? []) ev.push({ type: "span.start", id: `${s.actor.id}-${t}`, from: s.actor.id, to: toolId(t), at }, { type: "span.end", id: `${s.actor.id}-${t}`, at: at + 1 });
    if (s.task) ev.push({ type: "task.start", id: `task-${s.actor.id}`, actor: s.actor.id, title: s.task, at });
  }
  return ev;
}

export interface FleetDemo {
  runs: AgentRun[];
  /** Puts the runs under way: calls, tasks and one open approval. Call it after mount; the events carry the time. */
  start: () => void;
  /** Plays the simulation (spend ticks, an approval turns up now and then). Returns a stop function. */
  play: () => () => void;
  /** Asks for approval from the next agent that is not already waiting. */
  ask: () => void;
  /** Fails one running sub-agent; calling it again brings it back. */
  toggleFailure: () => void;
  /** Retry / Dismiss on a failed agent. */
  resolve: (id: string, action: "retry" | "dismiss") => void;
}

/** Builds the four runs with their agents; `start` puts them under way. */
export function createFleetDemo(): FleetDemo {
  const runs = TREES.map((t) => createAgentRun({ initial: { actors: actorsOf(t) } }));
  const start = () => {
    const at = Date.now();
    TREES.forEach((t, i) => runs[i].emit(setup(t, at)));
    // Release captain starts with a sub-agent deep in the tree already waiting on someone.
    runs[2].emit({ type: "approval.request", id: "visual-ok", actor: "visual", title: "Update 14 baseline screenshots", detail: "The checkout page changed in v2.8.", at });
  };

  const runOf = (id: string) => runs[TREES.findIndex((t) => t.specs.some((s) => s.actor.id === id))];
  const spend = new Map(ALL.map((s) => [s.actor.id, s.actor.spend ?? 0]));
  const failed = new Set<string>();
  let asked = 0;
  const ASKS: { actor: string; title: string; detail?: string }[] = [
    { actor: "replier", title: "Refund $49.00 to Dana Ortiz", detail: "Charge ch_3Nq was billed twice on 14 March." },
    { actor: "coder", title: "Push the pricing chart to main", detail: "chart/pricing.tsx, 1 file changed." },
    { actor: "docs", title: "Publish the v2.8 changelog", detail: "docs/changelog/2.8.md" },
    { actor: "researcher", title: "Open the competitor pricing sheet" },
    { actor: "writer", title: "Send the summary to #pricing" },
  ];

  const ask = () => {
    for (let n = 0; n < ASKS.length; n++) {
      const a = ASKS[(asked + n) % ASKS.length];
      const run = runOf(a.actor);
      const pending = run.getSnapshot().approvals.some((x) => x.actor === a.actor && !x.decision);
      if (pending || failed.has(a.actor)) continue;
      asked = (asked + n + 1) % ASKS.length;
      run.emit({ type: "approval.request", id: `ask-${a.actor}-${Date.now()}`, actor: a.actor, title: a.title, detail: a.detail });
      return;
    }
  };

  const toggleFailure = () => {
    const id = "qa";
    const run = runOf(id);
    if (failed.has(id)) {
      failed.delete(id);
      run.emit([{ type: "actor", actor: { id, type: "agent", label: "QA", state: "busy" } }, { type: "task.start", id: `task-${id}-retry-${Date.now()}`, actor: id, title: "End-to-end suite" }]);
    } else {
      failed.add(id);
      run.emit([{ type: "task.end", id: `task-${id}`, outcome: "failure", summary: "3 checkout tests failed" }, { type: "actor", actor: { id, type: "agent", label: "QA", state: "failed" } }]);
    }
  };

  const resolve = (id: string, action: "retry" | "dismiss") => {
    const run = runOf(id);
    if (action === "dismiss") {
      failed.delete(id);
      run.emit({ type: "actor", actor: { id, type: "agent", label: ALL.find((s) => s.actor.id === id)?.actor.label ?? id, state: "idle" } });
      return;
    }
    failed.delete(id);
    run.emit([{ type: "actor", actor: { id, type: "agent", label: ALL.find((s) => s.actor.id === id)?.actor.label ?? id, state: "busy" } }, { type: "task.start", id: `task-${id}-retry-${Date.now()}`, actor: id, title: "End-to-end suite" }]);
  };

  const play = () => {
    const iv = setInterval(() => {
      for (const s of ALL) {
        if (!s.rate || failed.has(s.actor.id)) continue;
        const next = (spend.get(s.actor.id) ?? 0) + s.rate * (0.6 + Math.random() * 0.8);
        spend.set(s.actor.id, next);
        runOf(s.actor.id).emit({ type: "actor", actor: { id: s.actor.id, type: "agent", label: s.actor.label, spend: next } });
      }
    }, 1000);
    const t = setTimeout(ask, 2000);
    return () => {
      clearInterval(iv);
      clearTimeout(t);
    };
  };

  return { runs, start, play, ask, toggleFailure, resolve };
}
