"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentLanes } from "@/components/ui/some-uiux/agent-lanes/agent-lanes";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Agent Lanes";

const AGENTS: Actor[] = [
  { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas Max 5", root: true },
  { id: "researcher", type: "agent", label: "Researcher", model: "Lumen 2 Pro" },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" },
  { id: "coder", type: "agent", label: "Coder", model: "Nova 5" },
  { id: "analyst", type: "agent", label: "Analyst", model: "Atlas Mini 5" },
  { id: "designer", type: "agent", label: "Designer", model: "Lumen 2 Flash" },
  { id: "qa", type: "agent", label: "QA", model: "Nova 5 Mini" },
  { id: "ops", type: "agent", label: "Ops", model: "Atlas 5" },
  { id: "support", type: "agent", label: "Support", model: "Atlas Mini 5" },
];

/** Tools a task touches: they show as the logos on its block. */
const TOOLS: Record<string, string[]> = {
  "Collect competitor pricing": ["Web search"],
  "Build the pricing chart": ["Forge"],
  "Draft the summary": ["Pagebook"],
  "Post to #pricing": ["Huddle"],
  "Summarise feedback": ["Canvasly", "Paylane"],
  "Design onboarding flow": ["Canvasly", "Paylane", "Ticketry"],
  "Check uptime report": ["Mail"],
  "Sync CRM": ["Community", "Tables"],
  "Triage new tickets": ["Python", "Shell", "Cache"],
  "Rotate API keys": ["Cloud"],
  "Analyse churn cohort": ["Main DB"],
  "Run regression suite": ["Shell"],
};

/** What the agents beyond the first four keep busy with. */
const CHURN: Record<string, string[]> = {
  analyst: ["Summarise feedback", "Analyse churn cohort"],
  designer: ["Design onboarding flow", "Check uptime report"],
  qa: ["Run regression suite", "Check uptime report"],
  ops: ["Rotate API keys", "Sync CRM"],
  support: ["Triage new tickets", "Summarise feedback"],
};

type Count = "4" | "6" | "9";
const COUNTS: Record<Count, number> = { "4": 4, "6": 6, "9": 9 };
const WINDOWS = { "60s": 60_000, "2m": 120_000, "5m": 300_000 } as const;
type WindowKey = keyof typeof WINDOWS;

const toolId = (label: string) => `tool-${label.toLowerCase().replace(/\W+/g, "-")}`;
const toolActors = (): Actor[] => [...new Set(Object.values(TOOLS).flat())].map((label) => ({ id: toolId(label), type: "tool", label }));

/** A small seeded random, so every run of the simulation plays the same. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const setup = (count: number): AgentEvent[] => [
  { type: "reset" },
  ...AGENTS.slice(0, count).map((actor): AgentEvent => ({ type: "actor", actor })),
  ...toolActors().map((actor): AgentEvent => ({ type: "actor", actor })),
];

/** The tool calls inside a task, as spans between `from` and `to` (ms, epoch). */
function callEvents(id: string, agent: string, title: string, from: number, to: number): AgentEvent[] {
  return (TOOLS[title] ?? []).flatMap((label, i): AgentEvent[] => {
    const at = from + 600 + i * 700;
    return at < to ? [{ type: "span.start", id: `${id}-s${i}`, from: agent, to: toolId(label), at }, { type: "span.end", id: `${id}-s${i}`, at: Math.min(to, at + 900) }] : [];
  });
}

/** What the lanes show when the page opens: three finished tasks handed along, and the orchestrator planning. */
function settled(run: AgentRun) {
  const now = Date.now();
  const history = [
    { id: "h1", actor: "researcher", title: "Collect competitor pricing", from: -52_000, to: -34_000, handoffTo: "coder" },
    { id: "h2", actor: "coder", title: "Build the pricing chart", from: -33_000, to: -17_000, handoffTo: "writer" },
    { id: "h3", actor: "writer", title: "Draft the summary", from: -16_000, to: -5_000 },
  ];
  run.emit([
    ...setup(4),
    ...history.flatMap((h): AgentEvent[] => [
      { type: "task.start", id: h.id, actor: h.actor, title: h.title, at: now + h.from },
      { type: "task.end", id: h.id, at: now + h.to, handoffTo: h.handoffTo },
    ]),
    { type: "task.start", id: "plan", actor: "lead", title: "Plan the pricing report", at: now },
  ]);
}

/** Plays the story: plan, research, chart, draft, and a post that waits for a human. Returns a stop function. */
function play(run: AgentRun, count: number): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const at = (ms: number, fn: () => void) => void timers.push(setTimeout(fn, ms));
  const task = (ms: number, id: string, actor: string, title: string, dur: number, handoffTo?: string) => {
    at(ms, () => run.emit([{ type: "task.start", id, actor, title }, ...callEvents(id, actor, title, Date.now(), Date.now() + dur)]));
    at(ms + dur, () => run.emit({ type: "task.end", id, handoffTo }));
  };
  run.emit(setup(count));
  run.emit({ type: "task.start", id: "plan", actor: "lead", title: "Plan the pricing report" });
  at(3500, () => run.emit({ type: "task.end", id: "plan", handoffTo: "researcher" }));
  task(7000, "research", "researcher", "Collect competitor pricing", 9000, "coder");
  task(22_000, "chart", "coder", "Build the pricing chart", 6000, "writer");
  task(34_000, "draft", "writer", "Draft the summary", 5000);
  at(41_000, () =>
    run.emit([
      { type: "task.start", id: "post", actor: "writer", title: "Post to #pricing" },
      { type: "span.start", id: "post-s0", from: "writer", to: toolId("Huddle") },
      { type: "approval.request", id: "post-ok", actor: "writer", task: "post", title: "Post the pricing summary to #pricing", detail: "Pricing is up 4% on the Team plan. Details in the attached chart." },
    ]),
  );

  // The other agents keep busy with their own work, started at staggered times.
  const rand = rng(7);
  for (const [i, agent] of AGENTS.slice(4, count).entries()) {
    const pool = CHURN[agent.id];
    let n = 0;
    const next = (ms: number) =>
      at(ms, () => {
        const title = pool[n % pool.length];
        const dur = 7000 + Math.floor(rand() * 8000);
        const id = `${agent.id}-${n}`;
        const fails = agent.id === "qa" && n === 0;
        run.emit([{ type: "task.start", id, actor: agent.id, title }, ...callEvents(id, agent.id, title, Date.now(), Date.now() + dur)]);
        at(dur, () => run.emit({ type: "task.end", id, outcome: fails ? "failure" : "success" }));
        n += 1;
        next(dur + 1500 + Math.floor(rand() * 3500));
      });
    next(1500 + i * 1100 + Math.floor(rand() * 1500));
  }
  return () => timers.forEach(clearTimeout);
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentLanesExample() {
  const run = useMemo(() => createAgentRun(), []);
  const [win, setWin] = useState<WindowKey>("60s");
  const [count, setCount] = useState<Count>("4");
  const stop = useRef<(() => void) | null>(null);

  // First paint: a finished stretch of history and the orchestrator planning, so the lanes are not empty.
  useEffect(() => {
    settled(run);
  }, [run]);
  useEffect(() => () => stop.current?.(), []);

  const start = useCallback(
    (n: Count) => {
      stop.current?.();
      stop.current = play(run, COUNTS[n]);
    },
    [run],
  );

  const onDecision = useCallback(
    (a: Approval, d: ApprovalDecision) => {
      if (a.task) run.emit({ type: "task.end", id: a.task, outcome: d === "approved" ? "success" : "failure" });
    },
    [run],
  );

  return (
    <>
      <AgentLanes run={run} window={WINDOWS[win]} onDecision={onDecision} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Window">
            <SegmentedControl aria-label="Window" size="sm" value={win} onValueChange={(v) => setWin(v as WindowKey)} options={Object.keys(WINDOWS).map((k) => ({ value: k, label: k }))} />
          </PanelRow>
          <PanelRow label="Agents">
            <SegmentedControl
              aria-label="Agents"
              size="sm"
              value={count}
              onValueChange={(v) => {
                setCount(v as Count);
                start(v as Count);
              }}
              options={(Object.keys(COUNTS) as Count[]).map((k) => ({ value: k, label: `${k} agents` }))}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={<Check />} className={PRESSED} onClick={() => start(count)}>
            Run the simulation
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
