"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import { createAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { AgentEvent } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "From a run";
export const flush = true;

/** The plan as written up front; the run fills in status, times and summaries by task id. */
const STEPS: PlanStep[] = [
  { id: "search", title: "Search the docs for rate limits" },
  { id: "draft", title: "Draft the answer" },
  { id: "check", title: "Check the numbers against the API" },
];

const setup = (run: AgentRun) =>
  run.emit([
    { type: "reset" },
    { type: "actor", actor: { id: "docs", type: "agent", label: "Docs agent", root: true } },
    { type: "approval.request", id: "plan-ok", actor: "docs", title: "Run this plan" },
  ]);

/** What the agent does once the plan is approved: the check fails, and it adds a step of its own to fix the draft. */
const SCRIPT: AgentEvent[][] = [
  [{ type: "task.start", id: "search", actor: "docs", title: "Search the docs for rate limits" }],
  [{ type: "task.end", id: "search", summary: "3 pages: 60 requests a minute per key" }, { type: "task.start", id: "draft", actor: "docs", title: "Draft the answer" }],
  [{ type: "task.end", id: "draft" }, { type: "task.start", id: "check", actor: "docs", title: "Check the numbers against the API" }],
  [{ type: "task.end", id: "check", outcome: "failure", summary: "The API returned 120 a minute" }, { type: "task.start", id: "fix", actor: "docs", title: "Correct the limit in the draft" }],
  [{ type: "task.end", id: "fix", summary: "Now says 120 a minute" }],
];

export default function FromARunExample() {
  const run = useMemo(() => createAgentRun(), []);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => {
    setup(run);
    return stop;
  }, [run]);

  const approve = useCallback(() => {
    stop();
    SCRIPT.forEach((events, i) => timers.current.push(setTimeout(() => run.emit(events), i * 1200)));
  }, [run]);
  const reset = () => {
    stop();
    setup(run);
  };

  return (
    <>
      <div className="px-4 py-10 sm:px-17">
        <AgentPlan title="Answer: API rate limits" steps={STEPS} run={run} actor="docs" approval="plan-ok" onApprove={approve} />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={reset}>Reset</Button>
        </div>
      </ExamplePanel>
    </>
  );
}
