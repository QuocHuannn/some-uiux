"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Actor, ActorState, AgentSnapshot } from "@/lib/some-uiux/types";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { rootAgent } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";

/** The card surface every panel of the page shares. */
export const SURFACE = cn(
  "rounded-2xl border bg-card text-card-foreground [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]",
  "shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent),0_1px_2px_rgb(0_0_0/0.04)]",
  "dark:[background:color-mix(in_srgb,var(--card)_70%,#000)]",
);
export const HAIR = "[border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]";

/** A small square with the actor's logo (model monogram, tool glyph, person). */
export function ActorTile({ actor, isRoot, size = 20, className }: { actor: Actor; isRoot?: boolean; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "grid flex-none place-items-center overflow-hidden rounded-[6px] border bg-card p-[3px] text-[10px] font-semibold text-foreground [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)] [&_svg]:size-full",
        className,
      )}
    >
      {actorIcon(actor, isRoot)}
    </span>
  );
}

export const usd = (n: number) => `$${n.toFixed(2)}`;

export function formatElapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  if (m === 0) return `${s}s`;
  const h = Math.floor(m / 60);
  if (h === 0) return `${m}m ${s % 60}s`;
  return `${h}h ${m % 60}m`;
}

export function formatClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A clock that ticks every second; frozen while `paused`. */
export function useNow(paused = false) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    if (paused) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [paused]);
  return now;
}

export const agentsOf = (snap: AgentSnapshot) => snap.actors.filter((a) => a.type === "agent");

/** First moment of the run: the earliest span, task or approval. */
export function runStart(snap: AgentSnapshot): number | undefined {
  const times = [...snap.spans.map((s) => s.startedAt), ...snap.tasks.map((t) => t.startedAt)];
  return times.length ? Math.min(...times) : undefined;
}

/** The agent in the side card: whoever waits on you, else the busiest specialist, else the lead. */
export function pickFocus(snap: AgentSnapshot, focusActor?: string): Actor | undefined {
  const agents = agentsOf(snap);
  if (focusActor) {
    const pinned = snap.actors.find((a) => a.id === focusActor);
    if (pinned) return pinned;
  }
  const pending = snap.approvals.find((a) => !a.decision);
  const waiting = (pending && agents.find((a) => a.id === pending.actor)) ?? agents.find((a) => a.state === "blocked");
  if (waiting) return waiting;
  const root = rootAgent(snap.actors);
  const calls = (id: string) => snap.spans.filter((s) => s.from === id).length;
  const busy = agents.filter((a) => a !== root && a.state === "busy").sort((a, b) => calls(b.id) - calls(a.id));
  return busy[0] ?? root;
}

export type RunStatus = "needs" | "running" | "paused" | "failed" | "done" | "idle";

export function runStatus(snap: AgentSnapshot, paused?: boolean): RunStatus {
  const agents = agentsOf(snap);
  if (snap.approvals.some((a) => !a.decision) || agents.some((a) => a.state === "blocked")) return "needs";
  if (paused) return "paused";
  if (agents.some((a) => a.state === "busy")) return "running";
  if (agents.some((a) => a.state === "failed")) return "failed";
  if (agents.length && agents.every((a) => a.state === "finished")) return "done";
  return "idle";
}

/** Rail and board order: waiting on you, working, failed, idle, done; then the run's own order. */
const ORDER: Record<ActorState, number> = { blocked: 0, busy: 1, failed: 2, idle: 3, finished: 4 };
export const byState = (agents: Actor[]) => agents.map((a, i) => [a, i] as const).sort(([a, i], [b, j]) => ORDER[a.state ?? "idle"] - ORDER[b.state ?? "idle"] || i - j).map(([a]) => a);

/** Grey shade per agent for the budget bar, darkest first. */
export function shade(i: number, n: number) {
  const pct = n <= 1 ? 88 : Math.round(88 - (i * 54) / (n - 1));
  return `color-mix(in srgb, var(--foreground) ${pct}%, var(--card))`;
}

/**
 * Mounts its children once they come within 400px of the viewport; until then a same-height skeleton holds the
 * place, so a page captured early is never blank. `lazy={false}` mounts at once (stills, server rendering).
 */
export function LazyMount({ lazy = true, height, rows = 4, children, className }: { lazy?: boolean; height: number; rows?: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(!lazy);
  useEffect(() => {
    if (shown) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setShown(true);
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setShown(true), { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  if (shown) return <>{children}</>;
  return (
    <div ref={ref} role="status" aria-busy="true" aria-label="Loading" style={{ height }} className={cn(SURFACE, "flex flex-col gap-4 p-5", className)}>
      <span className="h-3.5 w-28 rounded-full bg-muted" />
      {[82, 64, 73, 82, 64].slice(0, rows).map((w, i) => (
        <span key={i} className="h-3 rounded-full bg-muted" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}
