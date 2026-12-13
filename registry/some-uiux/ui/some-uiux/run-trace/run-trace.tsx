"use client";
/** @registry name="run-trace" type="ui" title="Run trace" description="Every call of a run on one time axis, with the agents in a rail beside it: each shows its status and what it is doing, and picking one filters the trace to its calls." */

import { useMemo, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { STATE_LABEL, STATE_TEXT, formatUsd } from "@/lib/some-uiux/status";
import type { Actor, ActorState } from "@/lib/some-uiux/types";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import { LazyPanel } from "../run-panels/lazy-panel";

export interface RunTraceProps {
  /** The one run every panel reads: actors, calls, tasks and approvals. */
  run: AgentRun;
  /** The agent whose calls show (controlled). `null` shows all. */
  agent?: string | null;
  defaultAgent?: string | null;
  onAgentChange?: (id: string | null) => void;
  /** Trace body height in px before it scrolls. Default 380. */
  maxHeight?: number;
  /** Heading; shows the picked agent's name after it. Default "Trace". */
  title?: string;
  /** Mount the trace when it comes within 400px of the viewport. Default true. */
  lazy?: boolean;
  /** Clock override for stills. */
  now?: number;
  className?: string;
}

const DOT: Record<ActorState, string> = { idle: "bg-muted-foreground/50", busy: "bg-sky-500", blocked: "bg-amber-500", failed: "bg-red-500", finished: "bg-emerald-500" };
const ORDER: Record<ActorState, number> = { blocked: 0, failed: 1, busy: 2, idle: 3, finished: 4 };

/** The state of an agent: its own `state`, else derived from its tasks and approvals. */
function stateOfActor(a: Actor, asks: boolean, open: boolean): ActorState {
  return a.state ?? (asks ? "blocked" : open ? "busy" : "idle");
}

export function RunTrace({ run, agent: agentProp, defaultAgent = null, onAgentChange, maxHeight = 380, title = "Trace", lazy = true, now, className }: RunTraceProps) {
  const snap = useAgentSnapshot(run)!;
  const [inner, setInner] = useState<string | null>(defaultAgent);
  const agent = agentProp !== undefined ? agentProp : inner;
  const pick = (id: string) => {
    const next = agent === id ? null : id;
    setInner(next);
    onAgentChange?.(next);
  };

  const agents = useMemo(() => {
    const rows = snap.actors
      .filter((a) => a.type === "agent")
      .map((a) => {
        const asks = snap.approvals.some((x) => x.actor === a.id && !x.decision);
        const open = snap.tasks.some((t) => t.actor === a.id && !t.outcome);
        return { actor: a, state: stateOfActor(a, asks, open) };
      });
    return rows.map((r, i) => ({ ...r, i })).sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.i - b.i);
  }, [snap]);

  const picked = agents.find((r) => r.actor.id === agent)?.actor;
  const spans = useMemo(() => (agent ? snap.spans.filter((s) => s.from === agent || s.to === agent) : snap.spans), [snap.spans, agent]);
  const heading: ReactNode = picked ? `${title} · ${picked.label}` : title;

  return (
    <div role="region" aria-label={`${title}, by agent`} className={cn("@container flex min-w-0 flex-col gap-4 @[900px]:grid @[900px]:grid-cols-[280px_minmax(0,1fr)] @[900px]:items-start", className)}>
      <section aria-label="Agents" className="rounded-2xl border border-border bg-card px-4 pb-0.5 pt-4 text-[13px] [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        <h3 className="px-0.5 pb-1.5 text-[12.5px] font-normal text-muted-foreground">Agents</h3>
        <ul>
          {agents.map(({ actor, state }) => {
            const on = actor.id === agent;
            const asks = snap.approvals.find((x) => x.actor === actor.id && !x.decision);
            const line = asks ? "Waiting on approval" : (actor.activity ?? "");
            return (
              <li key={actor.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(actor.id)}
                  className={cn("flex w-full items-start gap-2.5 rounded-lg px-0.5 py-[8.5px] text-left hover:bg-muted/40", on && "bg-muted/60", focusRing)}
                >
                  <span aria-hidden="true" className={cn("mt-[7px] size-2 flex-none rounded-full", DOT[state])} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate text-[13.5px] font-medium text-foreground">{actor.label}</span>
                      <span className={cn("flex-none text-[12px]", STATE_TEXT[state])}>{STATE_LABEL[state]}</span>
                    </span>
                    {line && <span className="truncate text-[12.5px] text-muted-foreground">{line}</span>}
                  </span>
                  <span className="flex-none pt-0.5 text-[12.5px] tabular-nums text-muted-foreground">{formatUsd(actor.spend ?? 0)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <LazyPanel lazy={lazy} height={maxHeight + 100} label="trace">
        <TraceWaterfall spans={spans} actors={snap.actors} title={heading} maxHeight={maxHeight} now={now} />
      </LazyPanel>
    </div>
  );
}

export default RunTrace;
