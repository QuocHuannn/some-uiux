"use client";
/** @registry name="run-overview" type="ui" title="Run overview" description="One run at a glance: status, elapsed time, spend against the budget and Pause / Stop, over the live call graph, with the agent that needs you in a slim side card." */

import { useEffect, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { formatUsd, rootAgent } from "@/lib/some-uiux/status";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import type { Actor, AgentSnapshot } from "@/lib/some-uiux/types";
import { Avatar, AvatarGroup } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Breadcrumb } from "@/components/ui/some-uiux/breadcrumb";
import { Button } from "@/components/ui/some-uiux/button";
import { Progress } from "@/components/ui/some-uiux/progress";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { AgentMonitor } from "@/components/ui/some-uiux/agent-monitor/agent-monitor";
import { LazyPanel } from "../run-panels/lazy-panel";

export interface RunOverviewProps {
  /** The one run every panel reads: actors, calls, tasks and approvals. */
  run: AgentRun;
  /** The run header. Default "Agent operations". */
  title?: string;
  /** Default Runs › Live. */
  breadcrumbs?: { label: string; href?: string }[];
  /** USD. Shown next to the spend as a thin bar in the header. Default 1. */
  budget?: number;
  /** Agent in the side card. Default: whoever waits on you, else the busiest specialist, else the lead. */
  focusActor?: string;
  /** Mount the heavy panel when it comes within 400px of the viewport. Default true. */
  lazy?: boolean;
  paused?: boolean;
  onPause?: () => void | string;
  onResume?: () => void | string;
  onStop?: () => void | string;
  onShare?: () => void | string;
  className?: string;
}

const icon = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PauseIcon = () => (
  <svg {...icon}>
    <path d="M5.5 3.5v9M10.5 3.5v9" />
  </svg>
);
const PlayIcon = () => (
  <svg {...icon}>
    <path d="M5 3.5l7 4.5-7 4.5z" />
  </svg>
);
const StopIcon = () => (
  <svg {...icon}>
    <rect x="4" y="4" width="8" height="8" rx="1.5" />
  </svg>
);
const ShareIcon = () => (
  <svg {...icon}>
    <path d="M8 10V2.5M5 5l3-2.5L11 5M3.5 8v4.5h9V8" />
  </svg>
);

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
}

type RunStatus = "running" | "waiting" | "paused" | "failed" | "finished";
const STATUS: Record<RunStatus, { label: string; tone: "info" | "warning" | "neutral" | "danger" | "success" }> = {
  running: { label: "Running", tone: "info" },
  waiting: { label: "Needs you", tone: "warning" },
  paused: { label: "Paused", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
  finished: { label: "Done", tone: "success" },
};

function statusOf(snap: AgentSnapshot, paused: boolean): RunStatus {
  const agents = snap.actors.filter((a) => a.type === "agent");
  if (snap.approvals.some((a) => !a.decision) || agents.some((a) => a.state === "blocked")) return "waiting";
  if (paused) return "paused";
  if (agents.some((a) => a.state === "failed")) return "failed";
  if (agents.length && agents.every((a) => a.state === "finished")) return "finished";
  return "running";
}

/** Whoever waits on you, else the busiest specialist, else the lead. */
export function pickFocus(snap: AgentSnapshot): Actor | undefined {
  const agents = snap.actors.filter((a) => a.type === "agent");
  const root = rootAgent(snap.actors);
  const waiting = snap.approvals.find((x) => !x.decision);
  const asked = waiting && agents.find((a) => a.id === waiting.actor);
  if (asked) return asked;
  const blocked = agents.find((a) => a.state === "blocked");
  if (blocked) return blocked;
  const busy = agents.filter((a) => a !== root && a.state === "busy").sort((a, b) => (b.spend ?? 0) - (a.spend ?? 0))[0];
  return busy ?? root;
}

function BudgetCard({ snap, budget }: { snap: AgentSnapshot; budget: number }) {
  const agents = snap.actors.filter((a) => a.type === "agent" && (a.spend ?? 0) > 0);
  const used = agents.reduce((s, a) => s + (a.spend ?? 0), 0);
  const pct = budget > 0 ? Math.min(100, (used / budget) * 100) : 0;
  const shade = (i: number) => `color-mix(in srgb, var(--su-accent, var(--primary)) ${Math.max(25, Math.round(100 - i * 9.4))}%, var(--background))`;
  return (
    <div role="region" aria-labelledby="su-ro-budget" className="flex flex-col rounded-2xl border border-border bg-card pb-3 text-[13px] text-card-foreground shadow-xs">
      <div className="flex items-start gap-3 px-5 pt-4.5">
        <h3 id="su-ro-budget" className="text-[15px] leading-snug font-semibold tracking-tight">
          Run budget
        </h3>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-3">
        <div className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-[26px] leading-none font-semibold tracking-tight">{formatUsd(used)}</span>
          <span className="text-[13px] text-muted-foreground">of {formatUsd(budget)}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums text-muted-foreground">
          {Math.round(pct)}% used · {formatUsd(Math.max(0, budget - used))} left
        </span>
      </div>
      <div className="px-5 pt-3">
        <div role="meter" aria-labelledby="su-ro-budget" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={used} aria-valuetext={`${formatUsd(used)} of ${formatUsd(budget)}`} className="relative h-2.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]">
          <span className="flex h-full gap-[2px] overflow-hidden rounded-full" style={{ width: `${pct}%` }}>
            {agents.map((a, i) => (
              <span key={a.id} className="h-full min-w-0 transition-[flex-grow] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ flexGrow: a.spend, flexBasis: 0, backgroundColor: shade(i) }} />
            ))}
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-background/90" style={{ left: "80%" }} />
        </div>
      </div>
      <div role="group" aria-label="Breakdown" className="flex flex-wrap gap-x-1 gap-y-1 px-4 pt-2.5">
        {agents.map((a, i) => (
          <span key={a.id} className="inline-flex h-7 items-center gap-1.5 rounded-[7px] px-1.5 text-[12.5px] tabular-nums" aria-label={`${a.label}: ${formatUsd(a.spend ?? 0)}, ${Math.round(((a.spend ?? 0) / (used || 1)) * 100)}% of used`}>
            <span aria-hidden="true" className="size-2 flex-none rounded-[3px]" style={{ backgroundColor: shade(i) }} />
            <span aria-hidden="true" className="grid size-3.5 flex-none place-items-center [&>*]:size-full [&_svg]:size-full">
              {actorIcon(a, a.root)}
            </span>
            <span className="text-foreground">{a.label}</span>
            <span className="text-muted-foreground">{formatUsd(a.spend ?? 0)}</span>
            <span className="text-muted-foreground">{Math.round(((a.spend ?? 0) / (used || 1)) * 100)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function RunOverview({ run, title = "Agent operations", breadcrumbs = [{ label: "Runs" }, { label: "Live" }], budget = 1, focusActor, lazy = true, paused = false, onPause, onResume, onStop, onShare, className }: RunOverviewProps) {
  const snap = useAgentSnapshot(run)!;
  const [announce, setAnnounce] = useState("");
  const [tick, setTick] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setTick(Date.now());
    if (paused) return;
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const status = statusOf(snap, paused);
  const agents = snap.actors.filter((a) => a.type === "agent");
  const spend = snap.actors.reduce((s, a) => s + (a.spend ?? 0), 0);
  const waiting = snap.approvals.filter((a) => !a.decision).length;
  const starts = [...snap.spans.map((s) => s.startedAt), ...snap.tasks.map((t) => t.startedAt)];
  const elapsed = starts.length && tick !== null ? Math.max(0, tick - Math.min(...starts)) : 0;
  const focus = snap.actors.find((a) => a.id === focusActor) ?? pickFocus(snap);
  const pct = budget > 0 ? Math.round((spend / budget) * 100) : 0;

  const fire = (fn?: () => void | string) => {
    const r = fn?.();
    if (typeof r === "string") setAnnounce(r);
  };

  return (
    <div className={cn("py-1", className)}>
      <div className="@container flex w-full flex-col gap-5">
        <header className="flex flex-col gap-2.5 pt-0.5 pb-4">
          <div role="status" aria-live="polite" className="sr-only">
            {announce}
          </div>
          <Breadcrumb size="sm" separator="slash" aria-label={`Breadcrumb: ${title}`} items={breadcrumbs} className="-ml-1 [&_[aria-current]]:font-normal" />
          <div className="flex items-start gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="min-w-0 text-[22px] leading-tight font-semibold tracking-tight text-balance">{title}</h1>
                <Badge tone={STATUS[status].tone} shape="pill" dot className="flex-none">
                  {STATUS[status].label}
                </Badge>
              </div>
            </div>
            <div className="flex flex-none items-center gap-2">
              <Button variant="secondary" icon={paused ? <PlayIcon /> : <PauseIcon />} onClick={() => fire(paused ? onResume : onPause)}>
                {paused ? "Resume" : "Pause"}
              </Button>
              <Button variant="destructive" icon={<StopIcon />} onClick={() => fire(onStop)}>
                Stop
              </Button>
              <Button icon={<ShareIcon />} onClick={() => fire(onShare)}>
                Share
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <ul aria-label="Details" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
              <li className="flex items-center gap-2">
                <span className="text-muted-foreground">Members</span>
                <AvatarGroup size="sm" max={4} label={`${agents.length} members`}>
                  {agents.map((a) => (
                    <Avatar key={a.id} label={a.model ? `${a.label} (${a.model})` : a.label} icon={modelIcon(a.model) ?? actorIcon(a, a.root)} />
                  ))}
                </AvatarGroup>
              </li>
              <li className="flex min-w-0 items-center gap-1.5">
                <span className="text-muted-foreground">Waiting on you</span>
                <span className="min-w-0 truncate text-foreground/85">{waiting}</span>
              </li>
              <li className="flex min-w-0 items-center gap-1.5">
                <span className="text-muted-foreground">Elapsed</span>
                <span className="min-w-0 truncate text-foreground/85">
                  <span className="tabular-nums">{formatElapsed(elapsed)}</span>
                </span>
              </li>
            </ul>
            <div className="flex w-full max-w-60 min-w-40 flex-col gap-1.5 @[640px]:w-60">
              <div className="text-[12px] text-muted-foreground tabular-nums">
                <span className="text-foreground">
                  {formatUsd(spend)} of {formatUsd(budget)}
                </span>{" "}
                <span>· {pct}%</span>
              </div>
              <Progress size="sm" tone="neutral" valueLabel="none" value={spend} max={budget} aria-label={`${formatUsd(spend)} of ${formatUsd(budget)} budget`} />
            </div>
          </div>
        </header>
        <LazyPanel lazy={lazy} height={575} label="call graph" className="min-h-[575px]">
          <div className="grid grid-cols-1 gap-4 @[1000px]:grid-cols-[minmax(0,1fr)_340px]">
            <section aria-label="Call graph" className="min-w-0">
              <AgentGraph run={run} layout="center" header="Call graph" height={527} intro={false} formatSpend={() => ""} />
            </section>
            <section aria-label="Focused agent and spend" className="flex min-w-0 flex-col gap-4">
              {focus && <AgentMonitor run={run} actor={focus.id} className="w-full max-w-none" />}
              <BudgetCard snap={snap} budget={budget} />
            </section>
          </div>
        </LazyPanel>
      </div>
    </div>
  );
}

export default RunOverview;
