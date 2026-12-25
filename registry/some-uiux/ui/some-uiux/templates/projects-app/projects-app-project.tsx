"use client";

/**
 * The project page: the header and tabs every project screen shares, the morning standup beside what the agents wait
 * on you for, the numbers, a milestone track that filters the tasks under it, and what happened lately.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Actor, Approval } from "@/lib/some-uiux/types";
import { cn } from "@/lib/some-uiux/utils";
import { SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { GroundedAnswer } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { StatStrip } from "@/components/ui/some-uiux/live-metrics/stat-strip";
import { MilestoneTrack } from "@/components/ui/some-uiux/milestone-track/milestone-track";
import { GroupedList, buildRows, type GroupedGroup, type GroupedItem } from "@/components/ui/some-uiux/grouped-list/grouped-list";
import { ActivityFeed, type ActivityItem } from "@/components/ui/some-uiux/blocks/application/activity-feed";
import { RelatedLinks } from "@/components/ui/some-uiux/related-links";
import { AGENTS, ME, NOW, PLAN, STAGES, type Project, type Stage, type Task } from "./projects-app-data";
import { Face, glyph, hrefOf, ICON, linkAction, Panel, PriorityIcon, RouteLink, StageIcon, TaskKey, useApp } from "./projects-app-parts";
import {
  byRank,
  daysFrom,
  formatDay,
  fromHash,
  HEALTH,
  isLate,
  milestoneInfo,
  milestoneOf,
  nameOf,
  pause,
  planReason,
  planTitle,
  plural,
  projectStats,
  scriptStandup,
  stageTitle,
  type Answer,
} from "./projects-app-utils";

/* ── Header and tabs, shared by Overview, Board, List and Timeline ── */

type Tab = "project" | "board" | "list" | "timeline";
const TABS: { id: Tab; label: string }[] = [
  { id: "project", label: "Overview" },
  { id: "board", label: "Board" },
  { id: "list", label: "List" },
  { id: "timeline", label: "Timeline" },
];

export function ProjectHeader({ project, tab }: { project: Project; tab: Tab }) {
  const { go, named, compact } = useApp();
  const health = HEALTH[project.health];
  const members = Object.keys(project.members);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 max-w-2xl flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.01em]">{project.name}</h1>
            <Badge tone={health.tone} dot size="sm">
              {health.label}
            </Badge>
          </div>
          {tab === "project" && <p className="text-[14px] leading-[22px] text-pretty text-muted-foreground">{project.summary}</p>}
        </div>
        <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
          <span className="tabular-nums">
            {formatDay(project.start)} to {formatDay(project.end)}
          </span>
          <span role="img" aria-label={`${members.length} members`} className="flex items-center">
            {members.slice(0, compact ? 4 : 7).map((id) => (
              <span key={id} className="-ml-1.5 flex rounded-full ring-2 ring-background first:ml-0">
                <Face id={id} size="xs" />
              </span>
            ))}
          </span>
        </div>
      </div>
      <Tabs links value={tab} variant="underline" className="shadow-[inset_0_-1px_0_var(--border)]">
        <TabsList aria-label={named(`${project.name} views`)} flush>
          {TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              href={hrefOf({ screen: t.id, id: project.id })}
              onClick={(e) => {
                e.preventDefault();
                go({ screen: t.id, id: project.id });
              }}
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}

/* ── The Planner's date move ── */

const ACTORS: Actor[] = AGENTS.map((a) => ({ id: a.id, type: "agent", label: a.name, icon: <SparkGlyph /> }));

/** The Planner's request as an Approval Prompt: Keep the dates or Move the dates. After a decision it folds to one line. */
export function PlanPrompt({ detail = "short", className }: { detail?: "short" | "full"; className?: string }) {
  const { plan, decision, decide, tasks } = useApp();
  if (!decision.decision && plan.moves.length === 0) return null;
  const approval: Approval = {
    id: PLAN.id,
    actor: PLAN.agent,
    title: decision.title ?? planTitle(plan),
    requestedAt: PLAN.requestedAt,
    decision: decision.decision,
    decidedAt: decision.decidedAt,
  };
  return (
    <ApprovalPrompt
      className={className}
      approvals={[approval]}
      actors={ACTORS}
      history={1}
      live={false}
      now={NOW}
      labels={{ approve: "Move the dates", deny: "Keep the dates", approved: "Moved", denied: "Kept", region: "The Planner's date move" }}
      onDecision={(_, d) => decide(d)}
      renderDetail={() => (
        <div className="mx-4 mb-3 flex flex-col gap-3">
          <p className="text-[13px] leading-5 text-muted-foreground">{planReason(tasks, plan)}</p>
          {detail === "full" && (
            <ul className="flex flex-col rounded-xl bg-foreground/[0.03] px-3 py-1.5 ring-1 ring-foreground/8">
              {plan.moves.map((m) => (
                <li key={m.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3 py-1 text-[13px]">
                  <span className="font-mono text-[11px] text-muted-foreground">{m.kind === "milestone" ? "Milestone" : m.id}</span>
                  <span className="truncate">{m.title}</span>
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <span className="text-muted-foreground line-through decoration-foreground/40">{formatDay(m.from.end)}</span>
                    <span aria-hidden="true" className="text-muted-foreground">
                      →
                    </span>
                    <span className="sr-only">moves to</span>
                    {formatDay(m.to.end)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    />
  );
}

/* ── Standup ── */

function Standup({ project }: { project: Project }) {
  const { tasks, issues, handlers, go } = useApp();
  const open = tasks.filter((t) => t.project === project.id && t.stage !== "done").length;
  const [state, setState] = useState<{ status: "writing" | "done" | "error"; answer?: Answer; read: number; at: string }>(() =>
    handlers.onStandup ? { status: "writing", read: open, at: "9:30" } : { status: "done", answer: scriptStandup(project.id, tasks, issues), read: open, at: "9:30" },
  );
  const run = useRef<AbortController | null>(null);

  const write = async (at: string) => {
    run.current?.abort();
    const ctrl = new AbortController();
    run.current = ctrl;
    setState((s) => ({ ...s, status: "writing" }));
    try {
      const answer = handlers.onStandup ? await handlers.onStandup(project.id, ctrl.signal) : (await pause(900, ctrl.signal), scriptStandup(project.id, tasks, issues));
      if (!ctrl.signal.aborted) setState({ status: "done", answer, read: open, at });
    } catch {
      if (!ctrl.signal.aborted) setState((s) => ({ ...s, status: "error" }));
    }
  };
  // With your own onStandup, the first one is written on mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it starts as "writing", so nothing draws twice
    if (handlers.onStandup) void write("9:30");
    return () => run.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  return (
    <section aria-labelledby={`standup-${project.id}`} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <header className="flex min-h-12 items-center gap-2.5 border-b border-border/70 px-4 py-2">
        <span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-md bg-muted text-foreground [&_svg]:size-3.5">
          <SparkGlyph />
        </span>
        <h2 id={`standup-${project.id}`} className="text-[14px] font-semibold">
          Standup
        </h2>
        <p className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground">
          Scribe read {state.read} open tasks at {state.at}
        </p>
        <Button variant="ghost" size="sm" loading={state.status === "writing"} onClick={() => void write(new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" }))}>
          Write again
        </Button>
      </header>
      <div className="px-5 pt-4 pb-5" aria-live="polite" aria-busy={state.status === "writing"}>
        {state.status === "writing" && !state.answer && <p className="animate-pulse text-[13.5px] text-muted-foreground motion-reduce:animate-none">Scribe is reading {open} open tasks…</p>}
        {state.status === "error" && <p className="mb-3 text-[13px] text-red-600 dark:text-red-400">The standup did not come through. Write it again.</p>}
        {state.answer && (
          <div className={cn("transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", state.status === "writing" && "opacity-50")}>
            <GroundedAnswer
              sentences={state.answer.sentences}
              sources={state.answer.sources}
              size="sm"
              onOpenSource={(s) => {
                const r = s.url ? fromHash(s.url) : null;
                if (r) go(r);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}

/* ── Waiting on you ── */

function WaitingOnYou({ project }: { project: Project }) {
  const { issues, approveIssue, plan, decision } = useApp();
  const own = issues.filter((i) => i.proposal.project === project.id);
  const planHere = PLAN.project === project.id && (plan.moves.length > 0 || !!decision.decision);
  const pending = own.length + (PLAN.project === project.id && plan.moves.length > 0 && !decision.decision ? 1 : 0);
  return (
    <Panel
      title="Waiting on you"
      count={pending}
      labelledBy={`waiting-${project.id}`}
      aside={
        <RouteLink to={{ screen: "triage" }} className={linkAction}>
          Triage
        </RouteLink>
      }
      bodyClassName="flex flex-col"
    >
      {planHere && <PlanPrompt className="px-3 pt-3" />}
      {own.length > 0 && (
        <div className={cn("flex flex-col", planHere && "border-t border-border/70")}>
          <p className="px-4 pt-3 pb-1 text-[12.5px] text-muted-foreground">
            <span className="font-medium text-foreground">Sorter</span> triaged {plural(own.length, "new issue")}
          </p>
          <ul className="flex flex-col pb-2">
            {own.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px]">{i.title}</p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {nameOf(i.proposal.owner).split(" ")[0]} · {milestoneOf(i.proposal.milestone)?.title} · {i.proposal.priority}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => approveIssue(i)} aria-label={`Approve: ${i.title}`}>
                  Approve
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!planHere && own.length === 0 && <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">Nothing waits on you here.</p>}
    </Panel>
  );
}

/* ── Milestones and their tasks ── */

/** A task as a Grouped List row. */
export type TaskRow = GroupedItem & { task: Task };
type Row = TaskRow;

export function taskRow(t: Task, extra?: { milestone?: string }): Row {
  return {
    id: t.id,
    task: t,
    leading: (
      <>
        <StageIcon stage={t.stage} />
        <TaskKey id={t.id} className="w-12 max-sm:hidden" />
      </>
    ),
    title: t.title,
    trailing: (
      <>
        {extra?.milestone && <span className="max-w-40 truncate text-[12px] text-muted-foreground max-md:hidden">{extra.milestone}</span>}
        {(t.thread?.length ?? 0) > 0 && (
          <span className="flex items-center gap-1 text-[12px] text-muted-foreground tabular-nums max-sm:hidden">
            {glyph(ICON.comment, "size-3.5")}
            <span className="sr-only">comments:</span>
            {t.thread!.length}
          </span>
        )}
        <PriorityIcon priority={t.priority} />
        <span className={cn("w-12 text-right text-[12px] tabular-nums", isLate(t) ? "font-medium text-red-600 dark:text-red-400" : "text-muted-foreground")}>{formatDay(t.due)}</span>
        <Face id={t.owner} size="xs" />
      </>
    ),
  };
}

/** Tasks in groups by stage, in board order. */
export function stageGroups(list: Task[], stages: Stage[] = STAGES.map((s) => s.id)): GroupedGroup<Row>[] {
  return stages
    .map((s) => ({ id: s, label: stageTitle(s), icon: <StageIcon stage={s} />, items: list.filter((t) => t.stage === s).sort(byRank).map((t) => taskRow(t)) }))
    .filter((g) => g.items.length > 0);
}

/** Moves a task to `index` among the visible rows of `group`: the rank between its new neighbours, and its new stage. */
export function placeTask(tasks: Task[], id: string, neighbours: Task[], index: number, patch: Partial<Task>): Task[] {
  const rest = neighbours.filter((t) => t.id !== id);
  const before = rest[index - 1];
  const after = rest[index];
  const rank = before && after ? (before.rank + after.rank) / 2 : before ? before.rank + 1 : after ? after.rank - 1 : 0;
  return tasks.map((t) => (t.id === id ? { ...t, ...patch, rank } : t));
}

function MilestoneTasks({ project }: { project: Project }) {
  const { tasks, go, reorder, named } = useApp();
  const info = milestoneInfo(project.id, tasks);
  const [picked, setPicked] = useState<string | null>(() => info.find((m) => m.state === "active" || m.state === "late")?.id ?? null);
  const m = info.find((x) => x.id === picked);
  const list = tasks.filter((t) => t.project === project.id && (picked ? t.milestone === picked : t.stage !== "done"));
  const groups = stageGroups(list, m && m.open === 0 ? ["done"] : ["in-review", "blocked", "in-progress", "todo"]);
  const height = Math.min(buildRows(groups, [], false).total, 396);
  const listId = `ms-list-${project.id}`;
  return (
    <Panel
      title="Milestones"
      count={`${info.filter((x) => x.state === "done").length} of ${info.length} done`}
      labelledBy={`ms-${project.id}`}
      aside={
        <RouteLink to={{ screen: "timeline", id: project.id }} className={linkAction}>
          Timeline
        </RouteLink>
      }
    >
      <MilestoneTrack
        label={named(`${project.name} milestones`)}
        controls={listId}
        value={picked}
        onValueChange={setPicked}
        milestones={info.map((x) => ({
          id: x.id,
          title: x.title,
          due: formatDay(x.due),
          state: x.state,
          progress: x.total ? x.done / x.total : 0,
          meta: x.state === "done" ? "Done" : `${x.open} open`,
        }))}
        className="border-b border-border/70 px-2.5"
      />
      <div id={listId} className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-3 px-1">
          <p className="text-[13px]">
            <span className="font-medium">{m ? m.title : "Every milestone"}</span> <span className="text-muted-foreground">{m ? (m.open ? `${m.open} open` : "all done") : `${list.length} open`}</span>
          </p>
          <RouteLink to={{ screen: "list", id: project.id, q: picked ? `milestone:${picked}` : "" }} className={linkAction}>
            Open in List
          </RouteLink>
        </div>
        {groups.length ? (
          <GroupedList<Row>
            groups={groups}
            height={height}
            label={named(m ? `${m.title} tasks` : "Open tasks")}
            onSelect={(row) => go({ screen: "task", id: row.id })}
            reorderAcrossGroups
            onReorder={(mv) => {
              const target = groups.find((g) => g.id === mv.to)!;
              const stage = mv.to as Stage;
              const next = placeTask(
                tasks,
                mv.item.id,
                target.items.map((r) => r.task),
                mv.index,
                mv.from === mv.to ? {} : { stage },
              );
              reorder(next, mv.from === mv.to ? `Moved ${mv.item.id}` : `${mv.item.id} moved to ${stageTitle(stage)}`, mv.from === mv.to ? [{ id: mv.item.id, patch: { rank: next.find((t) => t.id === mv.item.id)!.rank } }] : [{ id: mv.item.id, patch: { stage } }]);
            }}
          />
        ) : (
          <p className="py-6 text-center text-[13px] text-muted-foreground">No tasks in this milestone.</p>
        )}
      </div>
    </Panel>
  );
}

/* ── Lately and Needs attention ── */

function Lately({ project }: { project: Project }) {
  const { tasks } = useApp();
  const items = useMemo<ActivityItem[]>(() => {
    const out: ActivityItem[] = [];
    for (const t of tasks) {
      if (t.project !== project.id) continue;
      for (const e of t.events ?? []) out.push({ id: `${t.id}-${e.id}`, at: e.at, type: "change", actor: { name: nameOf(e.who), agent: AGENTS.some((a) => a.id === e.who) }, verb: e.text.replace(/ it /, ` ${t.id} `).replace(/ it$/, ` ${t.id}`), object: "", snippet: t.title });
      // Comments by others since yesterday evening are unread, so the feed names itself and counts them.
      for (const c of t.thread ?? []) out.push({ id: `${t.id}-${c.id}`, at: c.at, type: "comment", actor: { name: nameOf(c.author), agent: AGENTS.some((a) => a.id === c.author) }, verb: "commented on", object: t.id, snippet: c.body.replace(/@\[([^\]]+)\]\([^)]+\)/g, "@$1"), unread: c.author !== ME && c.at > NOW - 20 * 3_600_000 });
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 8);
  }, [tasks, project.id]);
  return <ActivityFeed items={items} now={NOW} filters={false} label="Lately" onMarkAllRead={() => {}} headingLevel={3} className="max-h-[420px]" />;
}

function NeedsAttention({ project }: { project: Project }) {
  const { tasks, go } = useApp();
  const s = projectStats(project.id, tasks);
  const item = (t: Task) => ({ id: t.id, key: t.id, title: t.title, href: hrefOf({ screen: "task", id: t.id }), status: <StageIcon stage={t.stage} />, statusLabel: stageTitle(t.stage) });
  const groups = [
    { id: "blocked", label: "Blocked", tone: "attention" as const, items: s.blocked.map(item) },
    { id: "late", label: "Late", tone: "attention" as const, items: s.late.map(item) },
    { id: "review", label: "Waiting for review", items: s.review.map(item) },
  ].filter((g) => g.items.length);
  if (!groups.length) return null;
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-xs">
      <RelatedLinks
        heading="Needs attention"
        readOnly
        groups={groups}
        onOpen={(it, _g, e) => {
          e.preventDefault();
          go({ screen: "task", id: it.id });
        }}
      />
    </div>
  );
}

/* ── The page ── */

export function ProjectScreen({ project }: { project: Project }) {
  const { tasks, issues, plan, decision, named } = useApp();
  const s = projectStats(project.id, tasks);
  const next = milestoneInfo(project.id, tasks).find((m) => m.state === "active" || m.state === "late");
  const days = next ? daysFrom(next.due) : 0;
  const triage = issues.filter((i) => i.proposal.project === project.id).length;
  const move = PLAN.project === project.id && plan.moves.length > 0 && !decision.decision ? 1 : 0;
  const blocker = s.blocked[0];
  return (
    <>
      <ProjectHeader project={project} tab="project" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Standup project={project} />
          <StatStrip
            label={named(`${project.name} numbers`)}
            stats={[
              { label: project.goal.label, value: `${project.goal.value}%`, note: project.goal.note, progress: project.goal.value / 100 },
              {
                label: "Next milestone",
                value: next ? (days === 0 ? "Today" : days < 0 ? `${-days} days late` : plural(days, "day")) : "None",
                note: next?.title ?? "Every milestone is done",
                tone: days < 0 ? "negative" : "neutral",
              },
              {
                label: "Blocked",
                value: <span className={s.blocked.length ? "text-red-600 dark:text-red-400" : undefined}>{s.blocked.length}</span>,
                note: blocker ? `${blocker.id} on ${blocker.after?.join(", ") ?? "a decision"}` : "Nothing is blocked",
                tone: blocker ? "negative" : "neutral",
                href: blocker ? hrefOf({ screen: "task", id: blocker.id }) : undefined,
              },
              { label: "Waiting on you", value: triage + move, note: `${triage} triage${move ? ", 1 date move" : ""}`, href: hrefOf({ screen: "triage" }) },
            ]}
          />
        </div>
        <WaitingOnYou project={project} />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        <MilestoneTasks project={project} />
        <div className="flex min-w-0 flex-col gap-4">
          <Lately project={project} />
          <NeedsAttention project={project} />
        </div>
      </div>
    </>
  );
}
