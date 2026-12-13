"use client";

import { useEffect, useState } from "react";
import { DashboardAgentOps } from "@/components/ui/some-uiux/dashboard-agent-ops/dashboard-agent-ops";
import { useAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit"
import { triageEvents } from "../../template-agent-ops/triage-run";

export const title = "Agent Ops Dashboard";

const ACTORS: Actor[] = [
  { id: "lead", type: "agent", label: "Orchestrator", model: "Atlas Max 5", root: true, state: "busy", activity: "Planning the pricing report", spend: 0.34 },
  { id: "researcher", type: "agent", label: "Researcher", model: "Lumen 2 Pro", state: "busy", activity: "Waiting for work", spend: 0.12 },
  { id: "writer", type: "agent", label: "Writer", model: "Atlas 5", state: "idle", activity: "Waiting for work", spend: 0.04 },
  { id: "coder", type: "agent", label: "Coder", model: "Nova 5", state: "busy", activity: "Waiting for work", spend: 0.02 },
  { id: "you", type: "human", label: "You" },
  { id: "web", type: "tool", label: "Web search" },
  { id: "forge", type: "tool", label: "Forge" },
  { id: "maindb", type: "tool", label: "Main DB" },
  { id: "pagebook", type: "tool", label: "Pagebook" },
  { id: "huddle", type: "tool", label: "Huddle" },
];
const LINKS: [string, string][] = [
  ["you", "lead"],
  ["lead", "researcher"],
  ["lead", "writer"],
  ["lead", "coder"],
  ["lead", "web"],
  ["lead", "forge"],
  ["lead", "maindb"],
  ["lead", "huddle"],
  ["researcher", "pagebook"],
];
/** What each agent does next in the simulation: [tool, call, activity, task]. */
const SCRIPT: [string, string, string, string, string][] = [
  ["researcher", "web", "search: competitor pricing pages", "Collecting competitor pricing", "Collect competitor pricing"],
  ["coder", "maindb", "query: plan prices by month", "Querying last quarter's prices", "Build the pricing chart"],
  ["researcher", "pagebook", "read: pricing notes", "Reading last quarter's notes", "Collect competitor pricing"],
  ["coder", "forge", "open PR: pricing chart", "Committing the chart", "Build the pricing chart"],
  ["writer", "pagebook", "write: pricing digest draft", "Drafting the digest", "Draft the summary"],
  ["lead", "huddle", "post to #pricing", "Posting the digest", "Post to #pricing"],
];

function simulate(run: AgentRun) {
  const now = Date.now();
  run.emit([{ type: "reset" }, ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })), ...LINKS.map(([from, to]): AgentEvent => ({ type: "link", from, to })), { type: "task.start", id: "plan", actor: "lead", title: "Plan the pricing report", at: now }]);
  let i = 0;
  const timers: ReturnType<typeof setTimeout>[] = [];
  // The orchestrator briefs its three agents first; the calls end before the first simulated step.
  run.emit(["researcher", "writer", "coder"].map((to): AgentEvent => ({ type: "span.start", id: `brief-${to}`, from: "lead", to, summary: "Brief" })));
  timers.push(setTimeout(() => run.emit(["researcher", "writer", "coder"].map((to): AgentEvent => ({ type: "span.end", id: `brief-${to}` }))), 2200));
  const tick = setInterval(() => {
    const step = SCRIPT[i % SCRIPT.length];
    if (!step) return;
    const [agent, tool, summary, activity, task] = step;
    const id = `sim-${i++}`;
    const actor = run.getSnapshot().actors.find((a) => a.id === agent);
    if (!actor) return;
    const taskId = `task-${task}`;
    const hasTask = run.getSnapshot().tasks.some((t) => t.id === taskId);
    run.emit([
      ...(hasTask ? [] : [{ type: "task.start", id: taskId, actor: agent, title: task } as AgentEvent]),
      { type: "actor", actor: { ...actor, state: "busy", activity, spend: Math.round(((actor.spend ?? 0) + 0.01) * 100) / 100 } },
      { type: "span.start", id, from: "lead", to: agent, summary: activity },
      { type: "span.start", id: `${id}-t`, from: agent, to: tool, summary },
    ]);
    timers.push(
      setTimeout(() => run.emit([{ type: "span.end", id: `${id}-t` }, { type: "span.end", id }]), 1800),
    );
  }, 2600);
  return () => {
    clearInterval(tick);
    timers.forEach(clearTimeout);
  };
}

export default function AgentOpsDashboardExample() {
  const run = useAgentRun();
  const [source, setSource] = useState<"simulated" | "replay">("simulated");
  const [full, setFull] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new source starts unpaused
    setPaused(false);
    if (source === "replay") {
      run.emit(triageEvents(Date.now()));
      return;
    }
    return simulate(run);
  }, [run, source]);

  const replay = source === "replay";
  return (
    <>
      <div className={full ? "fixed inset-0 z-50 overflow-auto bg-background p-6" : undefined}>
        {full && (
          <div className="mb-4 flex justify-end">
            <Button size="sm" variant="secondary" onClick={() => setFull(false)}>Exit full width</Button>
          </div>
        )}
        <DashboardAgentOps
          run={run}
          title={replay ? "Triage inbound tickets" : "Competitor pricing digest"}
          breadcrumbs={[{ label: "Runs" }, { label: replay ? "Support" : "Live" }]}
          budget={1}
          paused={paused}
          onPause={() => {
            setPaused(true);
            return "Run paused";
          }}
          onResume={() => {
            setPaused(false);
            return "Run resumed";
          }}
          onShare={() => "Link copied"}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data source">
            <SegmentedControl
              aria-label="Data source"
              size="sm"
              value={source}
              onValueChange={(v) => setSource(v as "simulated" | "replay")}
              options={[
                { value: "simulated", label: "Simulated run" },
                { value: "replay", label: "Replay a real run" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" aria-pressed={full} className={full ? PRESSED : undefined} onClick={() => setFull(!full)}>
            Full width
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
