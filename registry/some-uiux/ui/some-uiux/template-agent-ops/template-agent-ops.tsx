"use client";

import { useMemo, useState } from "react";
import type { AgentRun } from "@/lib/some-uiux/run";
import { useAgentSnapshot } from "@/lib/some-uiux/run";
import { cn } from "@/lib/some-uiux/utils";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import { LazyMount, pickFocus, runStart, useNow } from "./ops-utils";
import { AgentRail, FocusCard, OpsSection, RunBudget } from "./panels";
import { RunHeader, type Crumb, type RunControl } from "./run-header";
import { TaskBoard } from "./task-board";

export type { Crumb, RunControl } from "./run-header";

export interface TemplateAgentOpsProps {
  /** The one run every panel reads: actors, calls, tasks and approvals. */
  run: AgentRun;
  /** The run header. Default "Agent operations". */
  title?: string;
  /** Default Runs › Live. */
  breadcrumbs?: Crumb[];
  /** Total for the usage meter and the header bar (USD). Default 1. Warns at 80%. */
  budget?: number;
  /** Agent in the side card. Default: whoever waits on you, else the busiest specialist, else the lead. */
  focusActor?: string;
  /** Graph, trace and board mount within 400px of the viewport, held by a same-height skeleton. Default true. */
  lazy?: boolean;
  paused?: boolean;
  onPause?: RunControl;
  onResume?: RunControl;
  onStop?: RunControl;
  onShare?: RunControl;
  className?: string;
}

const CRUMBS: Crumb[] = [{ label: "Runs" }, { label: "Live" }];

/**
 * A whole operations page for one run: the overview (header, live graph, the agent that needs you, budget), the
 * trace with its agent rail, and the budget beside the board. Three sections 56px apart; from 1200px each
 * section's heading moves into a left column.
 */
export function TemplateAgentOps({ run, title = "Agent operations", breadcrumbs = CRUMBS, budget = 1, focusActor, lazy = true, paused, onPause, onResume, onStop, onShare, className }: TemplateAgentOpsProps) {
  const snap = useAgentSnapshot(run);
  // Until the clock mounts, the run reads as just started.
  const now = useNow(paused) ?? (snap ? runStart(snap) : undefined) ?? 0;
  const [picked, setPicked] = useState<string | null>(null);
  // The graph reads the run without spend: the budget card owns the money.
  const graphActors = useMemo(() => snap?.actors.map((a) => ({ ...a, spend: undefined })), [snap?.actors]);
  if (!snap) return null;
  const focus = pickFocus(snap, focusActor);
  const traceSpans = picked ? snap.spans.filter((s) => s.from === picked || s.to === picked) : snap.spans;

  return (
    <div className={cn("@container flex flex-col gap-[58px] text-[13px] text-foreground", className)}>
      <div className="flex flex-col gap-[18px]">
        <RunHeader snap={snap} now={now} title={title} breadcrumbs={breadcrumbs} budget={budget} paused={paused} onPause={onPause} onResume={onResume} onStop={onStop} onShare={onShare} />
        <LazyMount lazy={lazy} height={576}>
          <AgentGraph actors={graphActors} spans={snap.spans} links={snap.links} layout="center" height={527} header="Call graph" tintAgents clock={paused ? now : undefined} />
        </LazyMount>
        {focus && <FocusCard run={run} snap={snap} actor={focus} now={now} />}
        <RunBudget snap={snap} budget={budget} />
      </div>
      <OpsSection title="What it did" description="Every call on one time axis. Pick an agent to see only its calls.">
        <div className="grid gap-4 @[1000px]:grid-cols-[260px_minmax(0,1fr)]">
          <AgentRail snap={snap} selected={picked} onSelect={setPicked} />
          <LazyMount lazy={lazy} height={436}>
            <TraceWaterfall spans={traceSpans} actors={snap.actors} title="Trace" maxHeight={320} now={paused ? now : undefined} />
          </LazyMount>
        </div>
      </OpsSection>
      <OpsSection title="Cost and work" description="Spend by agent against the budget, and the tasks that are running, waiting on you or done.">
        <RunBudget snap={snap} budget={budget} />
        <LazyMount lazy={lazy} height={320} rows={5}>
          <TaskBoard run={run} snap={snap} now={now} />
        </LazyMount>
      </OpsSection>
    </div>
  );
}

export default TemplateAgentOps;
