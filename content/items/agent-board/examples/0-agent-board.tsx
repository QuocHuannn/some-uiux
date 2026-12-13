"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentBoard, type KanbanCard } from "@/components/ui/some-uiux/agent-board/agent-board";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Board";

const ACTORS: Actor[] = [
  { id: "you", type: "human", label: "You" },
  { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas 5", root: true, spend: 0.31 },
  { id: "researcher", type: "agent", label: "Researcher", model: "Lumen 2" },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5" },
  { id: "coder", type: "agent", label: "Coder", model: "Nova 5" },
  { id: "t-search", type: "tool", label: "Web search" },
  { id: "t-pagebook", type: "tool", label: "Pagebook" },
  { id: "t-forge", type: "tool", label: "Forge" },
  { id: "t-huddle", type: "tool", label: "Huddle" },
];

const CARDS: KanbanCard[] = [
  { id: "c12", key: "PRC-12", title: "Write the Q4 pricing brief", column: "queued", assignee: "you", tags: ["Docs"] },
  { id: "c14", key: "PRC-14", title: "Ask legal about annual discounts", column: "queued", assignee: "you", due: "Fri" },
  { id: "c9", key: "PRC-9", title: "Review the comparison chart", column: "review", assignee: "you", checklist: { done: 2, total: 4 } },
  { id: "c3", key: "PRC-3", title: "Agree the budget cap with finance", column: "done", assignee: "you" },
];

/** What each task's agent calls while it works: [tool actor, step label]. */
const STEPS: Record<string, [string, string][]> = {
  plan: [["t-pagebook", "Read the brief"], ["t-search", "Compare pricing"], ["t-forge", "Build chart"]],
  research: [["t-search", "Search competitor sites"], ["t-pagebook", "Save the notes"]],
  chart: [["t-forge", "Build chart"], ["t-forge", "Commit chart"]],
  draft: [["t-pagebook", "Write the summary"], ["t-pagebook", "Save the draft"]],
};
const EXPECTED: Record<string, number> = { plan: 8000, research: 15000, chart: 12000, draft: 10000, post: 8000 };
const ACTOR_OF: Record<string, string> = { plan: "lead", research: "researcher", chart: "coder", draft: "writer", post: "writer" };

const POST_DETAIL = "Hi team 👋 The pricing comparison is ready.\nPlan A $8 · Plan B $6.99 · Plan C $7.75 per seat.\nFull report: docs.example.com/pricing-report";

export default function AgentBoardExample() {
  const run = useMemo<AgentRun>(() => createAgentRun(), []);
  const [simulate, setSimulate] = useState(true);
  const [failedColumn, setFailedColumn] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ticker = useRef<ReturnType<typeof setInterval> | null>(null);
  const failNext = useRef(false);
  const spend = useRef<Record<string, number>>({});

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (ticker.current) clearInterval(ticker.current);
    ticker.current = null;
  }, []);
  const at = useCallback((ms: number, fn: () => void) => void timers.current.push(setTimeout(fn, ms)), []);

  /** While a task runs: its agent calls tools (steps) and spends a little each second. */
  const work = useCallback(
    (task: string, id: string, ms: number) => {
      const actor = ACTOR_OF[task] ?? "lead";
      const steps = STEPS[task] ?? [];
      let n = 0;
      const stepEvery = setInterval(() => {
        const [tool, label] = steps[n % Math.max(1, steps.length)] ?? [];
        if (!tool) return;
        const now = Date.now();
        run.emit([
          { type: "span.start", id: `${id}-s${n}`, from: actor, to: tool, summary: label, at: now - 450 },
          { type: "span.end", id: `${id}-s${n}`, at: now },
        ]);
        n++;
      }, 600);
      const pay = setInterval(() => {
        spend.current[actor] = (spend.current[actor] ?? 0) + 0.02;
        run.emit({ type: "actor", actor: { id: actor, spend: Number(spend.current[actor].toFixed(2)) } as Actor });
      }, 1000);
      at(ms, () => {
        clearInterval(stepEvery);
        clearInterval(pay);
      });
      timers.current.push(stepEvery as unknown as ReturnType<typeof setTimeout>, pay as unknown as ReturnType<typeof setTimeout>);
    },
    [run, at],
  );

  const startTask = useCallback(
    (task: string, id: string, title: string, ms: number, end: Partial<Extract<AgentEvent, { type: "task.end" }>>) => {
      const actor = ACTOR_OF[task] ?? "lead";
      const base = { researcher: 0.12, coder: 0.04, writer: 0.04 }[actor];
      if (base !== undefined) spend.current[actor] = base;
      run.emit([
        ...(base !== undefined ? ([{ type: "actor", actor: { id: actor, spend: base } as Actor }] as AgentEvent[]) : []),
        { type: "task.start", id, actor, title },
      ]);
      work(task, id, ms);
      at(ms, () => run.emit({ type: "task.end", id, ...end }));
    },
    [run, work, at],
  );

  const startChart = useCallback(() => {
    if (failNext.current) {
      failNext.current = false;
      run.emit([
        { type: "actor", actor: { id: "coder", activity: "Main DB: permission denied for table plans", spend: 0.04 } as Actor },
        { type: "task.start", id: "chart", actor: "coder", title: "Build the pricing chart" },
        { type: "span.start", id: "chart-bad", from: "coder", to: "t-forge", summary: "Query plans", at: Date.now() },
      ]);
      at(4000, () =>
        run.emit([
          { type: "span.end", id: "chart-bad", outcome: "failure", error: "Main DB: permission denied for table plans" },
          { type: "actor", actor: { id: "coder", activity: undefined } as Actor },
          { type: "task.end", id: "chart", outcome: "failure", summary: "Main DB: permission denied for table plans" },
        ]),
      );
    } else startTask("chart", "chart", "Build the pricing chart", 12_000, { summary: "Opened PR #42 with the chart.", handoffTo: "writer" });
  }, [run, at, startTask]);

  const post = useCallback(() => {
    run.emit([
      { type: "actor", actor: { id: "writer", spend: 0.04 } as Actor },
      { type: "task.start", id: "post", actor: "writer", title: "Post to #pricing" },
      { type: "approval.request", id: "post-ok", actor: "writer", task: "post", title: "Post the pricing report to #pricing", detail: POST_DETAIL },
    ]);
    work("post", "post", 600_000);
  }, [run, work]);

  const play = useCallback(() => {
    stop();
    spend.current = { lead: 0.31 };
    const now = Date.now();
    run.emit([
      { type: "reset" },
      ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
      { type: "actor", actor: { id: "lead", activity: "Planning the pricing report", spend: 0.31 } as Actor },
      { type: "task.start", id: "plan", actor: "lead", title: "Plan the pricing report", at: now - 500 },
      ...[0, 1, 2].flatMap((i): AgentEvent[] => [
        { type: "span.start", id: `plan-s${i}`, from: "lead", to: STEPS.plan[i][0], summary: STEPS.plan[i][1], at: now - 500 + i * 120 },
        { type: "span.end", id: `plan-s${i}`, at: now - 300 + i * 120 },
      ]),
    ]);
    work("plan", "plan", 8000);
    at(8000, () => {
      run.emit({ type: "actor", actor: { id: "lead", activity: undefined } as Actor });
      run.emit({ type: "task.end", id: "plan", summary: "Split into research, chart and write-up.", handoffTo: "researcher" });
    });
    at(8000, () => startTask("research", "research", "Collect competitor pricing", 15_000, { summary: "Pricing for Tasklane, Tidyboard and Ticketry, 3 tiers each.", handoffTo: "coder" }));
    at(23_000, startChart);
    at(35_000, () => startTask("draft", "draft", "Draft the summary", 10_000, { summary: "Draft saved in Pagebook." }));
    at(45_500, post);
  }, [run, stop, at, work, startTask, startChart, post]);

  useEffect(() => {
    if (simulate) play();
    else stop();
    return stop;
  }, [simulate, play, stop]);

  const decide = useCallback(
    (id: string, task: string | undefined, decision: "approved" | "denied") => {
      run.emit({ type: "approval.resolve", id, decision });
      if (task) run.emit({ type: "task.end", id: task, outcome: decision === "approved" ? "success" : "failure", summary: decision === "approved" ? "Posted to #pricing." : "Not posted: you said no." });
    },
    [run],
  );

  const expected = useCallback((t: { id: string }) => EXPECTED[t.id] ?? 10_000, []);

  return (
    <>
      <AgentBoard
        run={run}
        title="Pricing launch"
        defaultCards={CARDS}
        failedColumn={failedColumn}
        onApprove={(a) => decide(a.id, a.task, "approved")}
        onDeny={(a) => decide(a.id, a.task, "denied")}
        expectedDuration={expected}
        onRetry={(t) => {
          run.emit({ type: "task.start", id: t.id, actor: t.actor, title: t.title });
          startTask("chart", t.id, t.title, 9000, { summary: "Opened PR #42 with the chart.", handoffTo: "writer" });
        }}
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={simulate ? <Check /> : undefined} className={simulate ? PRESSED : UNPRESSED} aria-pressed={simulate} onClick={() => setSimulate((v) => !v)}>
              Run the simulation
            </Button>
            <Button variant="secondary" size="sm" icon={failedColumn ? <Check /> : undefined} className={failedColumn ? PRESSED : UNPRESSED} aria-pressed={failedColumn} onClick={() => setFailedColumn((v) => !v)}>
              Failed column
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={post}>
              Ask for approval
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const running = run.getSnapshot().tasks.find((t) => t.id === "chart" && !t.outcome);
                if (running) {
                  run.emit({ type: "task.end", id: "chart", outcome: "failure", summary: "Main DB: permission denied for table plans" });
                } else failNext.current = !failNext.current;
              }}
            >
              Toggle a failure
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
