"use client";
/** @registry part-of="task-detail" */

import type { Actor, AgentSnapshot, Approval, Task } from "@/lib/some-uiux/types";
import { actorIcon, PersonGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { formatUsd } from "@/lib/some-uiux/status";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import type { KanbanColumn, KanbanPerson } from "./kanban-types";
import { PersonMeta, type TaskDetailProps } from "./task-detail";
import { TaskGlyphs } from "./task-drawer";
import { formatDuration, relTime, type DetailActivity, type DetailStep, type PageHeaderAction, type PageHeaderMeta } from "./task-detail-utils";

export interface AgentDetailArgs {
  snap: AgentSnapshot;
  /** The task (or its id). Default: the task waiting on `approval`, else the newest running task, else the newest. */
  task?: Task | string;
  /** A pending approval for this task: Approve becomes the primary action, Deny sits next to it. */
  approval?: Approval;
  now: number;
  onApprove?: (approval: Approval) => void;
  onDeny?: (approval: Approval) => void;
  /** Retry, as the primary action of a failed task. */
  onRetry?: (task: Task) => void;
  /** "Open in run" in the ⋯ menu. */
  onOpenInRun?: (task: Task) => void;
  following?: boolean;
  /** A Follow / Following toggle. */
  onFollow?: (following: boolean) => void;
  /** What Copy link copies. Default the page URL with #task-<id>. */
  link?: string;
}

/** The columns an agent task sits in: its crumb after the board. */
export const AGENT_COLUMNS: KanbanColumn[] = [
  { id: "running", title: "Running" },
  { id: "review", title: "Needs review", tone: "warning" },
];

const asPerson = (a: Actor): KanbanPerson => ({ id: a.id, name: a.label, kind: a.type === "agent" ? "agent" : "person", model: a.model, icon: a.icon });

function pickTask(snap: AgentSnapshot, task: AgentDetailArgs["task"], approval?: Approval): Task | undefined {
  if (task) return typeof task === "string" ? snap.tasks.find((t) => t.id === task) : task;
  const byApproval = approval?.task && snap.tasks.find((t) => t.id === approval.task);
  if (byApproval) return byApproval;
  const latest = (list: Task[]) => list.reduce<Task | undefined>((best, t) => (!best || t.startedAt >= best.startedAt ? t : best), undefined);
  return latest(snap.tasks.filter((t) => !t.outcome)) ?? latest(snap.tasks);
}

/**
 * Task Detail props for an agent's task, from a run snapshot: the agent as owner (model logo), status from the
 * task and its approvals, steps from the agent's calls in the task's window (each opens a ToolCallCard), an events
 * timeline, the hand-off files, agent meta (started or took, handed to, spend) and the actions (Approve / Deny,
 * Retry, Follow, Copy link, Open in run). Spread the result into <TaskDetail>; add boardTitle yourself.
 */
export function agentDetailProps({ snap, task: taskArg, approval: approvalArg, now, onApprove, onDeny, onRetry, onOpenInRun, following = false, onFollow, link }: AgentDetailArgs): TaskDetailProps {
  const task = pickTask(snap, taskArg, approvalArg);
  if (!task) return { card: { id: "none", column: "running", title: "No task yet" }, columns: AGENT_COLUMNS, steps: [], activity: [], primaryAction: null, actions: [], moreActions: [] };

  const actors = new Map(snap.actors.map((a) => [a.id, a]));
  const actor = actors.get(task.actor);
  const approval = approvalArg ?? snap.approvals.find((a) => a.task === task.id && !a.decision);
  const pending = !!approval && !approval.decision && !task.outcome;
  const state = task.outcome ?? (pending ? "blocked" : "running");

  const status =
    state === "blocked"
      ? { label: "Needs you", tone: "warning" as const }
      : state === "success"
        ? { label: "Done", tone: "success" as const }
        : state === "failure"
          ? { label: "Failed", tone: "danger" as const }
          : { label: "Working", tone: "info" as const };

  const description = pending && approval?.detail ? (
    <blockquote className="border-l-2 border-amber-500/70 pl-3.5 whitespace-pre-line text-foreground/85">{approval.detail}</blockquote>
  ) : task.outcome ? (
    task.summary
  ) : (
    actor?.activity
  );

  /* Meta: started (or took), handed to, spend. */
  const handTo = task.handoffTo ? actors.get(task.handoffTo) : undefined;
  const meta: PageHeaderMeta[] = [
    ...(handTo ? [{ id: "handoff", label: "Handed to", value: <PersonMeta person={asPerson(handTo)} /> }] : []),
    task.endedAt
      ? { id: "took", icon: <TaskGlyphs.clock />, label: "Took", value: formatDuration(task.endedAt - task.startedAt) }
      : { id: "started", icon: <TaskGlyphs.clock />, label: "Started", value: relTime(task.startedAt, now) },
    ...(actor?.spend !== undefined ? [{ id: "spend", icon: <TaskGlyphs.coin />, label: "Spend", value: <span className="tabular-nums">{formatUsd(actor.spend)}</span> }] : []),
  ];

  /* Steps: the agent's calls while the task ran. */
  const calls = snap.spans
    .filter((s) => s.from === task.actor && s.startedAt >= task.startedAt && (task.endedAt === undefined || s.startedAt <= task.endedAt))
    .sort((a, b) => a.startedAt - b.startedAt);
  const steps: DetailStep[] = calls.map((s) => {
    const to = actors.get(s.to);
    const st = s.outcome === "failure" ? "failed" : s.outcome ? "done" : "running";
    return {
      id: s.id,
      title: s.summary ?? to?.label ?? s.to,
      status: st,
      meta: st === "running" ? "Running" : formatDuration((s.endedAt ?? now) - s.startedAt),
      icon: to ? actorIcon(to) : undefined,
      expand: <ToolCallCard span={s} actors={snap.actors} now={now} />,
    };
  });

  /* Events, newest first. */
  const who = actor?.label ?? task.actor;
  const person = actor ? asPerson(actor) : undefined;
  const activity: DetailActivity[] = [{ id: `${task.id}-start`, who, person, text: "started the task", at: task.startedAt }];
  for (const s of calls)
    if (s.outcome === "failure") activity.push({ id: `${s.id}-err`, who, person, text: `hit an error in ${actors.get(s.to)?.label ?? s.to}`, at: s.endedAt ?? s.startedAt });
  for (const a of snap.approvals.filter((x) => x.task === task.id)) {
    activity.push({ id: `${a.id}-ask`, who: actors.get(a.actor)?.label ?? who, person: actors.get(a.actor) ? asPerson(actors.get(a.actor) as Actor) : person, text: `asked to “${a.title}”`, at: a.requestedAt });
    if (a.decision) activity.push({ id: `${a.id}-decide`, who: "You", icon: <PersonGlyph />, text: `${a.decision} “${a.title}”`, at: a.decidedAt ?? a.requestedAt });
  }
  if (task.outcome && task.endedAt !== undefined)
    activity.push({
      id: `${task.id}-end`,
      who,
      person,
      text: task.outcome === "failure" ? "failed the task" : handTo ? `handed off to ${handTo.label}` : "finished the task",
      at: task.endedAt,
    });
  activity.sort((a, b) => b.at - a.at);

  const files = task.handoffItems?.map((it) => ({ id: it.id, label: it.label, lost: it.lost }));

  /* Actions. */
  const follow: PageHeaderAction | null = onFollow ? { id: "follow", label: following ? "Following" : "Follow", icon: <TaskGlyphs.bell />, onSelect: () => onFollow(!following) } : null;
  const copy: PageHeaderAction = {
    id: "copy-link",
    label: "Copy link",
    icon: <TaskGlyphs.link />,
    onSelect: () => void writeClipboard(link ?? (typeof location === "undefined" ? `#task-${task.id}` : `${location.origin}${location.pathname}#task-${task.id}`)).catch(() => {}),
  };
  const openInRun: PageHeaderAction | null = onOpenInRun ? { id: "open-in-run", label: "Open in run", icon: <TaskGlyphs.external />, onSelect: () => onOpenInRun(task) } : null;
  const compact = <T,>(xs: (T | null | false | undefined)[]) => xs.filter((x): x is T => !!x);

  let primaryAction: PageHeaderAction | null = null;
  let actions: PageHeaderAction[];
  let moreActions: PageHeaderAction[];
  if (pending && approval) {
    primaryAction = onApprove ? { id: "approve", label: "Approve", icon: <TaskGlyphs.check />, variant: "primary", onSelect: () => onApprove(approval) } : null;
    actions = compact([onDeny && { id: "deny", label: "Deny", onSelect: () => onDeny(approval) }, follow]);
    moreActions = compact([copy, openInRun]);
  } else {
    if (state === "failure" && onRetry) primaryAction = { id: "retry", label: "Retry", icon: <TaskGlyphs.retry />, variant: "primary", onSelect: () => onRetry(task) };
    actions = compact([follow, copy]);
    moreActions = compact([openInRun]);
  }

  return {
    card: { id: task.id, column: state === "running" ? "running" : state === "blocked" ? "review" : "done", title: task.title },
    columns: AGENT_COLUMNS,
    owner: person,
    status,
    description,
    meta,
    steps,
    activity,
    files,
    primaryAction,
    actions,
    moreActions,
    now,
  };
}
