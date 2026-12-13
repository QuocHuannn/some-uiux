"use client";
/** @flow slug="review-a-finished-run" */

/**
 * Review a finished run: three tabs over one run. Run Overview (elapsed time and spend against the budget over the call
 * graph), Run Trace (every call on one time axis, filtered by agent, the failed one in red) and Run Review Queue (grade
 * what the run told people and export the graded answers as eval cases). Feed `run` from your trace store, wire
 * `onShare` to copy a link, and `onReviewChange` and `onExport` to your eval store.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/review-a-finished-run
 */
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { AgentRun } from "@/lib/some-uiux/run";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { RunOverview } from "@/components/ui/some-uiux/run-overview/run-overview";
import { RunTrace } from "@/components/ui/some-uiux/run-trace/run-trace";
import { RunReviewQueue, type EvalCase, type ReviewLabel, type ReviewRun, type Reviews, type RunReview } from "@/components/ui/some-uiux/run-review-queue/run-review-queue";

export type ReviewAFinishedRunStage = "overview" | "trace" | "review";

export interface ReviewAFinishedRunFlowProps {
  /** The finished run: actors, calls, tasks and approvals. Overview and Trace read the same store. */
  run: AgentRun;
  /** The run's name, over the overview. Default "Agent operations". */
  title?: string;
  /** Default Runs › Live. */
  breadcrumbs?: { label: string; href?: string }[];
  /** USD the run was allowed to spend. Default 1. */
  budget?: number;
  /** The agent in the overview's side card. Default: whoever waits on you, else the busiest specialist, else the lead. */
  focusActor?: string;
  /** Share on the overview. Return a string to announce it ("Link copied"). */
  onShare?: () => void | string;
  /** The agent whose calls the trace shows (controlled); `null` shows every call. */
  agent?: string | null;
  defaultAgent?: string | null;
  onAgentChange?: (id: string | null) => void;
  /** What the run told people, one review run each, in queue order. */
  runs: ReviewRun[];
  /** Error labels for a bad answer. Default: six common ones. */
  labels?: ReviewLabel[];
  /** Reviews by run id (controlled). Leave it out and the flow keeps them across tabs, starting from `defaultReviews`. */
  reviews?: Reviews;
  defaultReviews?: Reviews;
  /** Every grade, label and ideal answer. Save it on your side. */
  onReviewChange?: (runId: string, review: RunReview) => void;
  /** Adds Export to the queue: the graded answers as eval cases. A rejection shows its message. */
  onExport?: (cases: EvalCase[]) => Promise<unknown> | void;
  /** Replaces the queue's nothing-to-review state. */
  empty?: ReactNode;
  /** Fixes the trace and queue clocks, for tests and screenshots. */
  now?: number;
  /** Controlled stage (the tab). Leave it out and the flow keeps its own. */
  stage?: ReviewAFinishedRunStage;
  defaultStage?: ReviewAFinishedRunStage;
  onStageChange?: (stage: ReviewAFinishedRunStage) => void;
  className?: string;
}

const TABS: { value: ReviewAFinishedRunStage; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "trace", label: "Trace" },
  { value: "review", label: "Review" },
];

/** See what the run cost and who did what, follow its calls to the one that failed, and grade what it told people. */
export function ReviewAFinishedRunFlow({ run, title, breadcrumbs, budget, focusActor, onShare, agent: agentProp, defaultAgent = null, onAgentChange, runs, labels, reviews: reviewsProp, defaultReviews, onReviewChange, onExport, empty, now, stage: stageProp, defaultStage = "overview", onStageChange, className }: ReviewAFinishedRunFlowProps) {
  const [own, setOwn] = useState<ReviewAFinishedRunStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: ReviewAFinishedRunStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  // The trace's agent and the reviews outlive a tab switch.
  const [ownAgent, setOwnAgent] = useState<string | null>(defaultAgent);
  const agent = agentProp !== undefined ? agentProp : ownAgent;
  const [ownReviews, setOwnReviews] = useState<Reviews>(defaultReviews ?? {});
  const reviews = reviewsProp ?? ownReviews;
  const left = runs.filter((r) => !reviews[r.id]?.grade).length;

  return (
    <Tabs variant="pill" size="sm" value={stage} onValueChange={(v) => go(v as ReviewAFinishedRunStage)} className={cn("flex min-w-0 flex-col gap-4", className)}>
      <TabsList aria-label="Run views" className="self-start">
        {TABS.map((t) => (
          <TabsTrigger key={t.value} value={t.value} badge={t.value === "review" && left ? left : undefined}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview">
        <RunOverview run={run} title={title} breadcrumbs={breadcrumbs} budget={budget} focusActor={focusActor} onShare={onShare} />
      </TabsContent>
      {/* The trace's rail sits beside the calls from 900px: it measures this column. */}
      <TabsContent value="trace" className="@container">
        <RunTrace
          run={run}
          agent={agent}
          now={now}
          onAgentChange={(id) => {
            setOwnAgent(id);
            onAgentChange?.(id);
          }}
        />
      </TabsContent>
      <TabsContent value="review">
        <RunReviewQueue
          runs={runs}
          labels={labels}
          reviews={reviews}
          onReviewChange={(id, r) => {
            setOwnReviews((s) => ({ ...s, [id]: r }));
            onReviewChange?.(id, r);
          }}
          onExport={onExport}
          empty={empty}
          now={now}
        />
      </TabsContent>
    </Tabs>
  );
}

export default ReviewAFinishedRunFlow;
