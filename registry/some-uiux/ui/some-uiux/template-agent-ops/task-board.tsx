"use client";

import { useState } from "react";
import { ArrowRight, Check, Clock, Lock, Plus } from "lucide-react";
import type { AgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentSnapshot, Approval, Task } from "@/lib/some-uiux/types";
import { rootAgent } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ActorTile, SURFACE, agentsOf, formatClock, usd } from "./ops-utils";

type Column = "running" | "needs" | "done";
type Card = { key: string; column: Column; actor: Actor; task?: Task; approval?: Approval; draft?: string };

const COLUMNS: { id: Column; label: string; dot: string }[] = [
  { id: "running", label: "Running", dot: "bg-sky-500" },
  { id: "needs", label: "Needs you", dot: "bg-amber-500" },
  { id: "done", label: "Done", dot: "bg-emerald-500" },
];

function Spinner() {
  return <span aria-hidden="true" className="size-2.5 animate-spin rounded-full border-[1.5px] border-current border-r-transparent" />;
}

function TaskCard({ card, snap, now, onDecide }: { card: Card; snap: AgentSnapshot; now: number; onDecide: (a: Approval, d: "approved" | "denied") => void }) {
  const { actor, task, approval, column } = card;
  const root = rootAgent(snap.actors);
  const start = task?.startedAt ?? approval?.requestedAt ?? now;
  const end = task?.endedAt ?? now;
  const spans = snap.spans.filter((s) => s.from === actor.id && s.startedAt >= start && s.startedAt <= end);
  const lastTool = snap.actors.find((a) => a.id === spans[spans.length - 1]?.to);
  const handoff = task?.handoffTo ? snap.actors.find((a) => a.id === task.handoffTo) : undefined;

  if (card.draft !== undefined)
    return (
      <div className={cn(SURFACE, "p-3")}>
        <input autoFocus defaultValue={card.draft} aria-label="Card title" className="w-full bg-transparent text-[13.5px] font-semibold outline-none" />
      </div>
    );

  return (
    <article
      className={cn(
        SURFACE,
        "relative flex flex-col gap-2.5 p-3",
        column === "running" && "ring-[3px] ring-sky-500/12",
        column === "needs" && "ring-[3px] ring-amber-500/15",
      )}
    >
      <div className="mb-1 flex items-start gap-2.5">
        <ActorTile actor={actor} isRoot={actor === root} size={24} className="rounded-[7px] p-1" />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[12.5px] font-medium">{actor.label}</div>
          {actor.model && <div className="truncate text-[11.5px] text-muted-foreground">{actor.model}</div>}
        </div>
        {column === "running" && (
          <span className="absolute top-[27px] right-3 inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[11.5px] font-medium text-sky-700 dark:text-sky-400">
            <Spinner /> Live
          </span>
        )}
        {column === "needs" && (
          <span className="absolute top-[27px] right-3 inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[11.5px] font-medium text-amber-700 dark:text-amber-400">
            <span className="size-1.5 rounded-full bg-amber-500" /> Review
          </span>
        )}
        {column === "done" && (
          <span className="absolute top-[27px] right-3 inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-400">
            <Check className="size-3" /> Done
          </span>
        )}
      </div>
      <h4 className={cn("text-[13px] leading-snug font-semibold", column === "done" && "text-muted-foreground")}>{task?.title ?? approval?.title}</h4>
      {column === "running" && (
        <div>
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
            {lastTool && <ActorTile actor={lastTool} size={18} className="rounded-[5px]" />}
            <span className="truncate">{actor.activity}</span>
          </div>
          <div className="mt-[11px] h-[3px] rounded-full bg-muted" />
        </div>
      )}
      {column === "needs" && approval && (
        <>
          {approval.detail && <p className="line-clamp-2 border-l-2 border-amber-400 pl-2.5 text-[12px] leading-relaxed text-muted-foreground">{approval.detail}</p>}
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => onDecide(approval, "denied")} className="h-8 rounded-lg border bg-card text-[12.5px] font-medium hover:bg-muted [border-color:color-mix(in_srgb,var(--foreground)_12%,transparent)]">Deny</button>
            <button type="button" onClick={() => onDecide(approval, "approved")} className="h-8 rounded-lg bg-foreground text-[12.5px] font-medium text-background hover:opacity-90">Approve</button>
          </div>
        </>
      )}
      {column === "done" && task?.summary && <p className="truncate text-[12px] text-muted-foreground">{task.summary}</p>}
      <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground tabular-nums">
        <Clock className="size-3" />
        {formatClock(end - start)}
        <span aria-hidden="true">·</span>
        {usd(actor.spend ?? 0)}
        {column !== "needs" && spans.length > 0 && <span className="ml-auto">{spans.length} {spans.length === 1 ? "step" : "steps"}</span>}
      </div>
      {handoff && (
        <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-muted px-1.5 py-1 text-[11.5px]">
          <ArrowRight className="size-3" />
          <ActorTile actor={handoff} size={16} className="rounded-full" />
          {handoff.label}
        </span>
      )}
    </article>
  );
}

/** The tasks of the run on a board: running, waiting on you, done; or one column per agent. */
export function TaskBoard({ run, snap, now }: { run: AgentRun; snap: AgentSnapshot; now: number }) {
  const [group, setGroup] = useState("status");
  const [drafts, setDrafts] = useState<{ key: string; column: string }[]>([]);
  const agents = agentsOf(snap);
  const byId = new Map(snap.actors.map((a) => [a.id, a]));
  const pending = snap.approvals.filter((a) => !a.decision);
  const cards: Card[] = [];
  for (const t of snap.tasks) {
    const actor = byId.get(t.actor);
    if (!actor) continue;
    const approval = pending.find((a) => a.task === t.id);
    if (approval) cards.push({ key: t.id, column: "needs", actor, task: t, approval });
    else cards.push({ key: t.id, column: t.outcome ? "done" : "running", actor, task: t });
  }
  // Finished work, newest first.
  cards.sort((a, b) => (a.column === "done" && b.column === "done" ? (b.task?.endedAt ?? 0) - (a.task?.endedAt ?? 0) : 0));
  for (const a of pending) {
    const actor = byId.get(a.actor);
    if (actor && !a.task) cards.push({ key: a.id, column: "needs", actor, approval: a });
  }
  const working = new Set(cards.filter((c) => c.column === "running").map((c) => c.actor.id)).size;
  const spent = agents.reduce((s, a) => s + (a.spend ?? 0), 0);
  const decide = (a: Approval, decision: "approved" | "denied") => {
    const actor = byId.get(a.actor);
    run.emit([
      { type: "approval.resolve", id: a.id, decision },
      ...(actor ? [{ type: "actor" as const, actor: { ...actor, state: "busy" as const } }] : []),
    ]);
  };
  const lanes =
    group === "status"
      ? COLUMNS.map((c) => ({ id: c.id, label: c.label, dot: c.dot, cards: cards.filter((x) => x.column === c.id), locked: c.id === "running" }))
      : agents.map((a) => ({ id: a.id, label: a.label, dot: "bg-muted-foreground/60", cards: cards.filter((x) => x.actor.id === a.id), locked: false }));

  return (
    <section aria-label="Tasks" className="@container">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-[13px]">
        <h3 className="text-[14px] font-semibold">Tasks</h3>
        <div className="flex items-center gap-3">
          <span className="text-[12px] text-muted-foreground">
            {working} {working === 1 ? "agent" : "agents"} working · {pending.length} {pending.length === 1 ? "needs" : "need"} you · {usd(spent)}
          </span>
          <SegmentedControl
            size="sm"
            aria-label="Group by"
            value={group}
            onValueChange={setGroup}
            options={[
              { value: "status", label: "Status" },
              { value: "assignee", label: "Assignee" },
            ]}
          />
        </div>
      </div>
      <div className="flex gap-3.5 overflow-x-auto">
        {lanes.map((lane) => (
          <div key={lane.id} className="flex w-[210px] min-w-[210px] flex-1 flex-col">
            <div className="flex items-center gap-2 px-1.5 pt-2 pb-4 text-[12.5px]">
              <span aria-hidden="true" className={cn("size-2 rounded-full", lane.dot)} />
              <span className="font-medium">{lane.label}</span>
              <span className="text-muted-foreground tabular-nums">{lane.cards.length}</span>
              {lane.locked && <Lock aria-label="Agents add these" className="ml-auto size-3 text-muted-foreground" />}
            </div>
            <div className="flex flex-1 flex-col gap-2.5 rounded-xl bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-[9px]">
              {lane.cards.map((c) => (
                <TaskCard key={c.key} card={c} snap={snap} now={now} onDecide={decide} />
              ))}
              {drafts
                .filter((d) => d.column === lane.id)
                .map((d) => (
                  <TaskCard key={d.key} card={{ key: d.key, column: "running", actor: agents[0] as Actor, draft: "" }} snap={snap} now={now} onDecide={decide} />
                ))}
              {!lane.locked && (
                <button type="button" onClick={() => setDrafts((ds) => [...ds, { key: `draft-${ds.length}`, column: lane.id }])} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Plus className="size-3.5" /> Add card
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
