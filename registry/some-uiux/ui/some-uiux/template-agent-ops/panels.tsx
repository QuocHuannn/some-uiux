"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Hand } from "lucide-react";
import type { AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentSnapshot } from "@/lib/some-uiux/types";
import { STATE_LABEL, STATE_TEXT, rootAgent } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { ActorTile, SURFACE, agentsOf, byState, shade, usd } from "./ops-utils";

/** m:ss since the request. */
function timer(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const PILL: Record<string, string> = {
  blocked: "bg-amber-500/12 text-amber-700 dark:text-amber-400 [--dot:var(--color-amber-500)]",
  busy: "bg-sky-500/12 text-sky-700 dark:text-sky-400 [--dot:var(--color-sky-500)]",
  failed: "bg-red-500/12 text-red-700 dark:text-red-400 [--dot:var(--color-red-500)]",
  finished: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 [--dot:var(--color-emerald-500)]",
  idle: "bg-muted text-muted-foreground [--dot:var(--muted-foreground)]",
};

function StatePill({ actor }: { actor: Actor }) {
  const state = actor.state ?? "idle";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium", PILL[state])}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-(--dot)" />
      {state === "busy" ? "Running" : STATE_LABEL[state]}
    </span>
  );
}

/** The agent in the side card: its pending approval with Decline / Allow, else what it is working on. */
export function FocusCard({ run, snap, actor, now }: { run: AgentRun; snap: AgentSnapshot; actor: Actor; now: number }) {
  const [open, setOpen] = useState(true);
  const pending = snap.approvals.filter((a) => a.actor === actor.id && !a.decision);
  const asked = snap.approvals.filter((a) => a.actor === actor.id);
  const approval = pending[0];
  const decide = (decision: "approved" | "denied") => {
    if (!approval) return;
    run.emit([
      { type: "approval.resolve", id: approval.id, decision },
      { type: "actor", actor: { ...actor, state: "busy", activity: decision === "approved" ? `Approved: ${approval.title}` : `Declined: ${approval.title}` } },
    ]);
  };
  const last = [...snap.spans].reverse().find((s) => s.from === actor.id && !s.outcome);
  const isRoot = rootAgent(snap.actors)?.id === actor.id;

  return (
    <section
      aria-label={`${actor.label}`}
      className={cn(SURFACE, "overflow-hidden shadow-[0_6px_16px_-8px_rgb(0_0_0/0.12)]")}
      onKeyDown={(e) => {
        if (!approval) return;
        if (e.key === "Escape") decide("denied");
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") decide("approved");
      }}
    >
      <div className="flex items-center gap-2.5 px-3 py-3">
        <ActorTile actor={actor} isRoot={isRoot} size={28} className="rounded-[8px] p-[5px]" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] leading-4 font-medium">{actor.label}</div>
          {approval && <div className="truncate text-[12px] leading-4 text-muted-foreground">Waiting on approval</div>}
        </div>
        <span className="text-[12.5px] font-medium tabular-nums">{usd(actor.spend ?? 0)}</span>
        <StatePill actor={actor} />
        <button type="button" aria-expanded={open} aria-label={open ? "Collapse" : "Expand"} onClick={() => setOpen(!open)} className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open &&
        (approval ? (
          <div className="px-3 pb-2.5">
            <div className="rounded-xl border border-amber-400/40 bg-amber-50 p-1.5 dark:border-amber-400/25 dark:bg-amber-500/8">
              <div className="flex items-center gap-2.5">
                <span className="grid size-6 place-items-center rounded-md border bg-card [border-color:color-mix(in_srgb,var(--foreground)_10%,transparent)]">
                  <Hand className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{approval.title}</span>
                <span className="text-[12.5px] text-muted-foreground tabular-nums">{timer(now - approval.requestedAt)}</span>
              </div>
              {approval.detail && <pre className="mt-1 rounded-md bg-amber-900/6 px-2 py-px font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap dark:bg-black/30">{approval.detail}</pre>}
            </div>
            <div className="mt-4 h-[3px] rounded-full bg-amber-500" />
            <div className="mt-[15px] flex items-center gap-2">
              <button type="button" onClick={() => decide("denied")} className="inline-flex h-7 items-center gap-2 rounded-lg px-2.5 text-[12.5px] text-muted-foreground hover:bg-muted hover:text-foreground">
                Decline <Kbd size="sm">Esc</Kbd>
              </button>
              <button type="button" onClick={() => decide("approved")} className="inline-flex h-7 items-center gap-2 rounded-lg bg-foreground px-3 text-[12.5px] font-medium text-background hover:opacity-90">
                Allow <Kbd size="sm" tone="inverse">↵</Kbd>
              </button>
              <span className="ml-auto text-[12px] text-muted-foreground tabular-nums">
                {asked.length - pending.length + 1}/{asked.length}
              </span>
            </div>
          </div>
        ) : (
          <div className="px-3 pb-[55px]">
            <div className="rounded-lg bg-muted/70 px-2.5 py-[11px] text-[12.5px] text-muted-foreground dark:bg-muted/40">{last?.summary ? `${last.summary}…` : actor.state === "busy" ? "Working..." : (actor.activity ?? "Waiting for work")}</div>
            <div className="mt-[18px] h-[3px] rounded-full bg-muted" />
          </div>
        ))}
    </section>
  );
}

/** Spend against the budget: the total, what is left, and one segment per agent. Warns at 80%. */
export function RunBudget({ snap, budget, className }: { snap: AgentSnapshot; budget: number; className?: string }) {
  const agents = agentsOf(snap);
  const root = rootAgent(snap.actors);
  const spent = agents.reduce((s, a) => s + (a.spend ?? 0), 0);
  const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const warn = pct >= 80;
  return (
    <section aria-label="Run budget" className={cn(SURFACE, "px-5 pb-6 pt-[19px]", className)}>
      <h3 className="text-[13.5px] font-semibold">Run budget</h3>
      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[24px] font-semibold tracking-tight tabular-nums">{usd(spent)}</span>
          <span className="text-[12.5px] text-muted-foreground">of {usd(budget)}</span>
        </div>
        <span className={cn("text-[12.5px] tabular-nums", warn ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
          {pct}% used · {usd(Math.max(0, budget - spent))} left
        </span>
      </div>
      <div className="relative mt-[11px] flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-muted" role="meter" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        {agents.map((a, i) => (
          <span key={a.id} className="h-full transition-[width] duration-300 first:rounded-l-full" style={{ width: `${budget > 0 ? ((a.spend ?? 0) / budget) * 100 : 0}%`, background: warn ? "var(--color-amber-500)" : shade(i, agents.length) }} />
        ))}
        <span aria-hidden="true" className="absolute inset-y-0 left-[80%] w-[2px] bg-card" />
      </div>
      <ul className="mt-[13px] flex flex-wrap gap-x-4 gap-y-[13px] text-[12.5px]">
        {agents.map((a, i) => (
          <li key={a.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-[2px]" style={{ background: shade(i, agents.length) }} />
            <ActorTile actor={a} isRoot={a === root} size={16} className="border-0 bg-transparent p-0" />
            <span>{a.label}</span>
            <span className="text-muted-foreground tabular-nums">
              {usd(a.spend ?? 0)}&nbsp; {spent > 0 ? Math.round(((a.spend ?? 0) / spent) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The agents beside the trace: state, what each is doing, spend. Picking one filters the trace to its calls. */
export function AgentRail({ snap, selected, onSelect, className }: { snap: AgentSnapshot; selected: string | null; onSelect: (id: string | null) => void; className?: string }) {
  const DOT: Record<string, string> = { blocked: "bg-amber-500", busy: "bg-sky-500", failed: "bg-red-500", finished: "bg-emerald-500", idle: "bg-muted-foreground/60" };
  return (
    <section aria-label="Agents" className={cn(SURFACE, "px-2 pt-[17px] pb-2", className)}>
      <h3 className="px-2.5 text-[12px] text-muted-foreground">Agents</h3>
      <ul className="mt-1 flex flex-col">
        {byState(agentsOf(snap)).map((a) => {
          const state = a.state ?? "idle";
          const on = selected === a.id;
          return (
            <li key={a.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(on ? null : a.id)}
                className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left hover:bg-muted/60", on && "bg-muted")}
              >
                <span aria-hidden="true" className={cn("mt-[17px] size-[7px] flex-none rounded-full", DOT[state])} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[13px] font-medium">{a.label}</span>
                    <span className={cn("text-[11.5px]", STATE_TEXT[state], state === "idle" && "text-muted-foreground")}>{STATE_LABEL[state]}</span>
                  </span>
                  <span className="block truncate text-[12px] text-muted-foreground">{a.activity ?? "Waiting for work"}</span>
                </span>
                <span className="text-[12px] text-muted-foreground tabular-nums">{usd(a.spend ?? 0)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A heading the section's block sits under; from 1200px it moves into a left column. */
export function OpsSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-[19px] @[1200px]:grid-cols-[240px_minmax(0,1fr)] @[1200px]:gap-10">
      <div>
        <h2 className="text-[14.5px] font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 max-w-[370px] text-[12.5px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

