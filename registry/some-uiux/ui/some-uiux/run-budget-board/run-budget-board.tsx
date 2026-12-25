"use client";
/** @registry name="run-budget-board" type="ui" title="Run budget and board" description="The run's spend split by agent beside its task board in three lanes: Running, Needs you and Done. A lane with no card is left out." */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { formatUsd } from "@/lib/some-uiux/status";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { AgentBoard, COLUMN_COLORS, type KanbanColumn } from "../agent-board/agent-board";

/** The three lanes. The board is AgentBoard with hideEmpty, so a lane with no card is left out until it has one. */
export const RUN_LANES: KanbanColumn[] = [
  { id: "running", title: "Running", color: COLUMN_COLORS.running, locked: true },
  { id: "review", title: "Needs you", color: COLUMN_COLORS.review },
  { id: "done", title: "Done", color: COLUMN_COLORS.done },
];

export interface RunBudgetBoardProps {
  /** The one run every panel reads: actors, calls, tasks and approvals. */
  run: AgentRun;
  /** The meter's total, in USD. Default 1. */
  budget?: number;
  /** The share (0..1) where the meter warns. Default 0.8. */
  warnAt?: number;
  /** The board's heading. Default "Tasks". */
  title?: string;
  /** Mount the heavy panel when it comes within 400px of the viewport; a same-height skeleton holds the place. Default true. */
  lazy?: boolean;
  className?: string;
}

/** Shade i of n: the foreground at full strength fading toward the background. */
const shade = (i: number, n: number) => `color-mix(in srgb, var(--foreground) ${n < 2 ? 100 : Math.round(100 - (i / (n - 1)) * 62)}%, var(--background))`;

function Meter({ run, budget, warnAt }: { run: AgentRun; budget: number; warnAt: number }) {
  const snap = useAgentSnapshot(run);
  const spenders = (snap?.actors ?? []).filter((a) => a.type === "agent" && (a.spend ?? 0) > 0);
  const total = spenders.reduce((n, a) => n + (a.spend ?? 0), 0);
  const share = budget > 0 ? total / budget : 0;
  const state = share >= 1 ? "over" : share >= warnAt ? "warn" : "ok";
  const left = budget - total;
  return (
    <section aria-label="Run budget" className="rounded-2xl border bg-card px-5 pb-[22px] pt-[18px] shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <h3 className="text-[14px] font-medium">Run budget</h3>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <span className="text-[28px] font-semibold leading-8 tracking-tight tabular-nums">{formatUsd(total)}</span>
          <span className="text-[13px] text-muted-foreground">of {formatUsd(budget)}</span>
        </p>
        <p className={cn("text-[12.5px] tabular-nums", state === "ok" ? "text-muted-foreground" : state === "warn" ? "text-amber-700 dark:text-amber-400" : "text-red-600 dark:text-red-400")}>
          {Math.round(share * 100)}% used · {left >= 0 ? `${formatUsd(left)} left` : `${formatUsd(-left)} over`}
        </p>
      </div>
      <div
        role="meter"
        aria-label="Spend against the budget"
        aria-valuemin={0}
        aria-valuemax={budget}
        aria-valuenow={Math.min(total, budget)}
        aria-valuetext={`${formatUsd(total)} of ${formatUsd(budget)}`}
        className="relative mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted"
      >
        {spenders.map((a, i) => (
          <span key={a.id} title={`${a.label} ${formatUsd(a.spend ?? 0)}`} className="h-full flex-none rounded-[2px] first:rounded-l-full" style={{ width: `${Math.min(100, ((a.spend ?? 0) / budget) * 100)}%`, background: shade(i, spenders.length) }} />
        ))}
        <span aria-hidden="true" className={cn("absolute inset-y-0 w-px", state === "ok" ? "bg-card" : "bg-amber-500")} style={{ left: `${warnAt * 100}%` }} />
      </div>
      <ul className="mt-3.5 flex flex-wrap gap-x-4 gap-y-3 text-[13px]">
        {spenders.map((a, i) => (
          <li key={a.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 flex-none rounded-[3px]" style={{ background: shade(i, spenders.length) }} />
            <span className="grid size-4 flex-none place-items-center [&>*]:size-full [&_svg]:size-full">{actorIcon(a)}</span>
            <span>{a.label}</span>
            <span className="text-muted-foreground tabular-nums">
              {formatUsd(a.spend ?? 0)} {Math.round(((a.spend ?? 0) / (total || 1)) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-hidden="true" className="grid gap-5 animate-pulse motion-reduce:animate-none">
      <div className="h-[222px] rounded-2xl border bg-card" />
      <div className="grid gap-4">
        <div className="h-7 w-2/5 rounded-md bg-muted" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[520px] rounded-2xl bg-muted/60" />
          ))}
        </div>
      </div>
    </div>
  );
}

const never = () => () => {};
const canObserve = () => typeof IntersectionObserver !== "undefined";

/** The run's spend by agent beside its task board in three lanes. The board mounts when it nears the viewport. */
export function RunBudgetBoard({ run, budget = 1, warnAt = 0.8, title = "Tasks", lazy = true, className }: RunBudgetBoardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const observes = useSyncExternalStore(never, canObserve, () => true);
  const [mounted, setMounted] = useState(!lazy);
  // Not lazy, or nothing to tell when it comes near: mount now. Once mounted it stays.
  if (!mounted && (!lazy || !observes)) setMounted(true);
  useEffect(() => {
    const el = ref.current;
    if (!lazy || !el || !canObserve()) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lazy]);

  return (
    <div ref={ref} className={cn("grid grid-cols-1 gap-4", className)}>
      {mounted ? (
        <>
          <Meter run={run} budget={budget} warnAt={warnAt} />
          <AgentBoard run={run} title={title} columns={RUN_LANES} hideEmpty />
        </>
      ) : (
        <Skeleton />
      )}
    </div>
  );
}

export default RunBudgetBoard;
