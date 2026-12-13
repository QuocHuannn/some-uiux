"use client";

import { Fragment, useState } from "react";
import { Pause, Play, Square, Upload } from "lucide-react";
import type { AgentSnapshot } from "@/lib/some-uiux/types";
import { rootAgent } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ActorTile, agentsOf, formatElapsed, runStart, runStatus, usd, type RunStatus } from "./ops-utils";

export interface Crumb {
  label: string;
  href?: string;
}

/** Header controls: a returned string is announced. */
export type RunControl = () => void | string;

export interface RunHeaderProps {
  snap: AgentSnapshot;
  now: number;
  title: string;
  breadcrumbs: Crumb[];
  budget: number;
  paused?: boolean;
  onPause?: RunControl;
  onResume?: RunControl;
  onStop?: RunControl;
  onShare?: RunControl;
}

const STATUS: Record<RunStatus, { label: string; cls: string; dot: string }> = {
  needs: { label: "Needs you", cls: "bg-amber-500/12 text-amber-700 dark:text-amber-400", dot: "bg-amber-500" },
  running: { label: "Running", cls: "bg-sky-500/12 text-sky-700 dark:text-sky-400", dot: "bg-sky-500" },
  paused: { label: "Paused", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  failed: { label: "Failed", cls: "bg-red-500/12 text-red-700 dark:text-red-400", dot: "bg-red-500" },
  done: { label: "Done", cls: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  idle: { label: "Idle", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
};

/** Breadcrumbs, the run's name and state, the controls, then who takes part, what waits on you, the clock and the budget bar. */
export function RunHeader({ snap, now, title, breadcrumbs, budget, paused, onPause, onResume, onStop, onShare }: RunHeaderProps) {
  const [said, setSaid] = useState("");
  const say = (fn?: RunControl) => () => {
    const out = fn?.();
    if (typeof out === "string") setSaid(out);
  };
  const agents = agentsOf(snap);
  const root = rootAgent(snap.actors);
  const status = STATUS[runStatus(snap, paused)];
  const waiting = snap.approvals.filter((a) => !a.decision).length;
  const start = runStart(snap);
  const spent = agents.reduce((s, a) => s + (a.spend ?? 0), 0);
  const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const shown = agents.slice(0, 4);

  return (
    <header className="@container flex flex-col gap-3 pt-2 pb-4">
      <nav aria-label="Breadcrumb" className="-mb-[3px] text-[12.5px] text-muted-foreground">
        <ol className="flex items-center gap-2">
          {breadcrumbs.map((c, i) => (
            <Fragment key={i}>
              {i > 0 && <li aria-hidden="true" className="opacity-60">/</li>}
              <li className={cn(i === breadcrumbs.length - 1 && "text-foreground/80")}>{c.href ? <a href={c.href} className="hover:text-foreground">{c.label}</a> : c.label}</li>
            </Fragment>
          ))}
        </ol>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="truncate text-[20px] font-semibold tracking-tight">{title}</h1>
          <span className={cn("inline-flex flex-none items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium", status.cls)}>
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", status.dot)} />
            {status.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {paused ? (
            <Button variant="secondary" icon={<Play />} onClick={say(onResume)} className="h-8.5 px-4 text-[13px]">Resume</Button>
          ) : (
            <Button variant="secondary" icon={<Pause />} onClick={say(onPause)} className="h-8.5 px-4 text-[13px]">Pause</Button>
          )}
          {onStop && (
            <Button
              variant="secondary"
              icon={<Square />}
              onClick={say(onStop)}
              className="h-8.5 border-red-500/25 bg-red-500/8 px-4 text-[13px] text-red-700 shadow-none hover:bg-red-500/12 dark:bg-red-500/10 dark:text-red-400"
            >
              Stop
            </Button>
          )}
          <Button variant="primary" icon={<Upload />} onClick={say(onShare)} className="h-8.5 px-4 text-[13px]">Share</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[12.5px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="flex items-center gap-2">
            Members
            <span className="flex -space-x-1.5">
              {shown.map((a) => (
                <ActorTile key={a.id} actor={a} isRoot={a === root} size={20} className="rounded-full ring-2 ring-background" />
              ))}
              {agents.length > shown.length && (
                <span className="grid size-5 place-items-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground ring-2 ring-background">+{agents.length - shown.length}</span>
              )}
            </span>
          </span>
          {waiting > 0 && (
            <span>
              Waiting on you <span className="ml-1 font-medium text-foreground tabular-nums">{waiting}</span>
            </span>
          )}
          <span>
            Elapsed <span className="ml-1 font-medium text-foreground tabular-nums">{start === undefined ? "0s" : formatElapsed(now - start)}</span>
          </span>
        </div>
        <div className="flex w-full max-w-60 flex-col gap-1.5 @lg:w-60">
          <span className="text-[12px]">
            <span className="text-foreground tabular-nums">{usd(spent)} of {usd(budget)}</span> · {pct}%
          </span>
          <span className="h-1 overflow-hidden rounded-full bg-muted" role="meter" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span className={cn("block h-full rounded-full transition-[width] duration-300", pct >= 80 ? "bg-amber-500" : "bg-foreground")} style={{ width: `${Math.min(100, pct)}%` }} />
          </span>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">{said}</span>
    </header>
  );
}
