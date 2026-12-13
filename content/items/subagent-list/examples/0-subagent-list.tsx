"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SubagentList, type Subagent } from "@/components/ui/some-uiux/subagent-list/subagent-list";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Subagent List";

interface Plan {
  id: string;
  name: string;
  model: string;
  task: string;
  steps: string[];
  /** Seconds to finish. */
  takes: number;
  tokens: number;
  result: string;
}

const PLANS: Plan[] = [
  { id: "a", name: "Competitor pricing", model: "Model S", task: "Collect current list prices for the five closest competitors.", steps: ["Searching pricing pages", "Reading plan tables", "Normalising to monthly USD"], takes: 9, tokens: 18_400, result: "Median entry plan is $24 per seat; two competitors dropped their free tier this quarter." },
  { id: "b", name: "Churn interviews", model: "Model S", task: "Summarise the 14 churn interviews from October.", steps: ["Opening interview notes", "Tagging reasons", "Counting themes"], takes: 12, tokens: 26_900, result: "Price came up in 9 of 14 interviews, always next to missing SSO." },
  { id: "c", name: "Usage by plan", model: "Model F", task: "Pull seats and active days per plan from the warehouse.", steps: ["Running seats_by_plan.sql", "Joining active days", "Checking outliers"], takes: 7, tokens: 6_200, result: "Team plan accounts use 61% of their seats; Pro accounts use 88%." },
  { id: "d", name: "Discount history", model: "Model F", task: "List every discount above 20% granted this year.", steps: ["Querying billing events", "Grouping by sales rep"], takes: 10, tokens: 9_800, result: "37 discounts above 20%, 22 of them on annual Team plans." },
];

const COST_PER_TOKEN = 0.000012;

function snapshot(t: number, failing: boolean, stopped: Map<string, number>, retried: Map<string, number>): Subagent[] {
  return PLANS.map((p, i) => {
    // A stopped helper keeps the time, progress and tokens it had when it was stopped.
    const stopAt = stopped.get(p.id);
    if (stopAt !== undefined) {
      const row = snapshot(stopAt, failing, new Map(), retried)[i] as Subagent;
      return { ...row, status: "stopped", activity: undefined, result: "Stopped by you" };
    }
    const start = retried.get(p.id) ?? (i === 3 ? 4 : 0);
    const local = t - start;
    const fails = failing && p.id === "b" && !retried.has(p.id);
    if (local < 0) return { id: p.id, name: p.name, model: p.model, task: p.task, status: "queued" };
    if (fails && local >= 6) return { id: p.id, name: p.name, model: p.model, task: p.task, status: "failed", result: "The notes folder needs access. Ask an admin, then retry.", elapsedMs: 6000, progress: 0.5, tokens: 11_300, cost: 11_300 * COST_PER_TOKEN };
    const f = Math.min(1, local / p.takes);
    const tokens = Math.round(p.tokens * f);
    if (f >= 1) return { id: p.id, name: p.name, model: p.model, task: p.task, status: "done", result: p.result, elapsedMs: p.takes * 1000, progress: 1, tokens, cost: tokens * COST_PER_TOKEN };
    return { id: p.id, name: p.name, model: p.model, task: p.task, status: "running", activity: p.steps[Math.min(p.steps.length - 1, Math.floor(f * p.steps.length))], elapsedMs: local * 1000, progress: f, tokens, cost: tokens * COST_PER_TOKEN };
  });
}

export default function SubagentListExample() {
  const [t, setT] = useState(5);
  const [playing, setPlaying] = useState(true);
  const [failing, setFailing] = useState(true);
  const [stopped, setStopped] = useState<Map<string, number>>(new Map());
  const [retried, setRetried] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setT((x) => (x >= 40 ? x : Math.round((x + 0.5) * 10) / 10));
    }, 500);
    return () => clearInterval(id);
  }, [playing]);

  const agents = snapshot(t, failing, stopped, retried);
  const busy = agents.some((a) => a.status === "running" || a.status === "queued");

  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Should we raise the Team plan price in January?</p>
        <p className="text-[13.5px] leading-relaxed text-foreground/90">I split this into four questions and started a helper on each.</p>
        <SubagentList
          agents={agents}
          lead={{ name: "Pricing lead", model: "Model L", status: busy ? "waiting" : "running" }}
          onStop={(id) => setStopped((s) => new Map(s).set(id, t))}
          onRetry={(id) => {
            setStopped((s) => {
              const n = new Map(s);
              n.delete(id);
              return n;
            });
            setRetried((r) => new Map(r).set(id, t));
            setPlaying(true);
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Run">
            <SegmentedControl
              aria-label="Run"
              size="sm"
              value={playing ? "play" : "pause"}
              onValueChange={(v) => setPlaying(v === "play")}
              options={[
                { value: "play", label: "Playing" },
                { value: "pause", label: "Paused" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Interviews">
            <SegmentedControl
              aria-label="Interviews"
              size="sm"
              value={failing ? "fails" : "works"}
              onValueChange={(v) => setFailing(v === "fails")}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setT(0);
              setStopped(new Map());
              setRetried(new Map());
              setPlaying(true);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
