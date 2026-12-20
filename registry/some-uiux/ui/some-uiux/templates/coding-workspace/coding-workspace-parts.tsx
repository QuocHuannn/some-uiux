"use client";

/**
 * Shared pieces of the Coding Workspace: the app context every screen reads, glyphs, repository and status marks,
 * the actor mark (a person's initials or an agent's tile), the panel frame, the criteria meter and the task sheet
 * that every screen opens.
 */
import { createContext, useContext, useId, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { cn } from "@/lib/some-uiux/utils";
import { ACTOR_BY_ID, ACTORS, PRIORITY_TITLE, REPO_BY_ID, SPEC_BY_ID, STATUS_TITLE, STATUSES, ago, type Actor, type Priority, type RepoId, type Task, type TaskStatus } from "./coding-workspace-data";

export type View = "overview" | "board" | "repo" | "specs" | "graph" | "analytics";

export interface WorkspaceCtx {
  tasks: Task[];
  /** Change one task; `message` goes to the toast with Undo. */
  updateTask: (id: string, patch: Partial<Task>, message?: string) => void;
  /** Replace the whole list (a board drop); `message` goes to the toast with Undo. */
  setTasks: (tasks: Task[], message: string) => void;
  go: (view: View, opts?: { repo?: RepoId; spec?: string }) => void;
  openTask: (id: string) => void;
  /** Prefixes accessible names so several workspaces on one page stay unique. */
  named: (label: string) => string;
}

export const Ctx = createContext<WorkspaceCtx | null>(null);
export function useWorkspace() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWorkspace needs the Coding Workspace template above it");
  return ctx;
}

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  overview: "M2.5 2.5h4.5v5h-4.5zM9 2.5h4.5v3H9zM9 7.5h4.5v6H9zM2.5 9.5h4.5v4h-4.5z",
  board: "M2.5 3h3v10h-3zM6.5 3h3v6.5h-3zM10.5 3h3v8h-3z",
  specs: "M4 2h5.5L12 4.5V14H4zM9.5 2v2.5H12M6 7.5h4M6 10h4",
  graph: "M4 4.5a1.5 1.5 0 1 0 0-.01M12 4a1.5 1.5 0 1 0 0-.01M8 12.5a1.5 1.5 0 1 0 0-.01M5.3 5.3 7.1 11M10.8 5 8.9 11M5.5 4.2h5",
  analytics: "M2.5 13.5h11M4.5 11V8M7.5 11V4.5M10.5 11V6.5",
  repo: "M3.5 2.5h8v11h-8zM3.5 11h8M6 2.5v8.5",
  check: "M3.5 8.5l3 3 6-7",
  close: "M4 4l8 8M12 4l-8 8",
  arrow: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  play: "M5 3.5v9l7-4.5z",
  refresh: "M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5",
  search: "M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM14 14l-3-3",
  warn: "M8 2.5 14 13H2zM8 6.5v3M8 11.2h.01",
  spark: "M8 2v3M8 11v3M2 8h3M11 8h3M4 4l2 2M10 10l2 2M12 4l-2 2M6 10l-2 2",
  clock: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 5v3l2 1.5",
  dollar: "M10.5 4.5c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2.1 2.7 1 2.7 2.3-1.2 2.1-2.7 2.1c-1.2 0-2.2-.5-2.7-1.4M8 2v12",
  merge: "M5 3.5a1.5 1.5 0 1 0 0-.01M5 13a1.5 1.5 0 1 0 0-.01M11 9a1.5 1.5 0 1 0 0-.01M5 5v6.5M5 6c0 2 2 3 4.5 3",
} as const;

/** A repository's colour dot and name. */
export function RepoTag({ repo, className, short }: { repo: RepoId; className?: string; short?: boolean }) {
  const r = REPO_BY_ID[repo];
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: r.color }} />
      <span className="truncate">{short ? r.name.replace("marlow-", "") : r.name}</span>
    </span>
  );
}

/** A status ring: empty for queued, a quarter for running, half for review, a check for merged. Shape, not colour, carries it. */
export function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  const tone = { queued: "text-muted-foreground", running: "text-indigo-600 dark:text-indigo-400", review: "text-amber-600 dark:text-amber-400", merged: "text-emerald-600 dark:text-emerald-400" }[status];
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none", tone, className)}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={status === "queued" ? "2.2 2" : undefined} />
      {status === "running" && <path d="M8 8V3.5A4.5 4.5 0 0 1 12.5 8z" fill="currentColor" />}
      {status === "review" && <path d="M8 3.5a4.5 4.5 0 0 1 0 9z" fill="currentColor" />}
      {status === "merged" && <path d="M5.3 8.2l1.8 1.8 3.6-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

/** Priority as rising bars with the word for screen readers. */
export function PriorityMark({ priority, className }: { priority: Priority; className?: string }) {
  const n = { urgent: 4, high: 3, normal: 2, low: 1 }[priority];
  return (
    <svg viewBox="0 0 16 16" role="img" aria-label={`${PRIORITY_TITLE[priority]} priority`} className={cn("size-3.5 flex-none", priority === "urgent" ? "text-red-600 dark:text-red-400" : "text-muted-foreground", className)}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={2 + i * 3.2} y={12 - (i + 1) * 2.4} width="2.2" height={(i + 1) * 2.4} rx="0.6" fill="currentColor" opacity={i < n ? 1 : 0.25} />
      ))}
    </svg>
  );
}

const AGENT_HUE: Record<string, string> = { atlas: "#6366f1", nova: "#0ea5e9", sable: "#8b5cf6" };

/** A person's initials or an agent's tile with a spark. */
export function ActorMark({ actor, size = "xs" }: { actor?: Actor; size?: "xs" | "sm" | "md" }) {
  if (!actor) return <span aria-hidden="true" className="size-5 flex-none rounded-full border border-dashed border-border" />;
  if (actor.kind === "agent")
    return (
      <span aria-hidden="true" className={cn("grid flex-none place-items-center rounded-md text-white", size === "xs" ? "size-5" : size === "sm" ? "size-6" : "size-8")} style={{ background: AGENT_HUE[actor.id] ?? "#6366f1" }}>
        {glyph(ICON.spark, size === "md" ? "size-4" : "size-3")}
      </span>
    );
  return <Avatar label={actor.name} initials={actor.name.split(" ").map((p) => p[0]).join("")} size={size} shape="circle" />;
}

/** The icon tile an agent gets on the board (KanbanPerson.icon). */
export const agentIcon = (id: string) => (
  <span aria-hidden="true" className="grid size-full place-items-center rounded-[inherit] text-white" style={{ background: AGENT_HUE[id] ?? "#6366f1" }}>
    {glyph(ICON.spark, "size-3")}
  </span>
);

/** A card with a title row. Give `titleId` to label a region with it. */
export function Panel({ title, description, action, children, className, bodyClassName }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col rounded-2xl border bg-card", className)}>
      <div className="flex items-start gap-3 px-4 pt-3.5">
        <div className="min-w-0 flex-1">
          <h2 id={id} tabIndex={-1} className="rounded-[6px] text-[14px] font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn("min-w-0 flex-1 px-4 pb-4 pt-3", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Done of total criteria as a thin meter with the count. */
export function CriteriaMeter({ task, className }: { task: Task; className?: string }) {
  const done = task.criteria.filter((x) => x.done).length;
  const total = task.criteria.length;
  return (
    <span className={cn("inline-flex items-center gap-2 text-[12px] tabular-nums text-muted-foreground", className)}>
      <span aria-hidden="true" className="h-1 w-14 overflow-hidden rounded-full bg-muted">
        <span className={cn("block h-full rounded-full", done === total ? "bg-emerald-500" : "bg-foreground/60")} style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </span>
      <span>
        {done}/{total}
        <span className="sr-only"> criteria met</span>
      </span>
    </span>
  );
}

/** The task's side sheet: status, owner, acceptance criteria and its spec. Changes go through the context so every screen sees them. */
export function TaskSheet({ task, open, onOpenChange }: { task?: Task; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { updateTask, go } = useWorkspace();
  const spec = task?.spec ? SPEC_BY_ID[task.spec] : undefined;
  const owner = task?.assignee ? ACTOR_BY_ID[task.assignee] : undefined;
  return (
    <Sheet open={open && !!task} onOpenChange={onOpenChange} side="right" size="md" title={task ? task.title : "Task"} description={task ? `${task.id} · ${REPO_BY_ID[task.repo].name}` : undefined}>
      {task && (
        <div className="flex flex-col gap-5 pb-4">
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-[13px]">
            <span className="text-muted-foreground">Status</span>
            <Select
              size="sm"
              aria-label="Status"
              value={task.status}
              options={STATUSES.map((s) => ({ value: s.id, label: s.title }))}
              onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus, waiting: undefined }, `${task.id} moved to ${STATUS_TITLE[e.target.value as TaskStatus]}`)}
              className="w-40"
            />
            <span className="text-muted-foreground">Owner</span>
            <Select
              size="sm"
              aria-label="Owner"
              value={task.assignee ?? ""}
              placeholder="Nobody"
              options={ACTORS.map((a) => ({ value: a.id, label: a.kind === "agent" ? `${a.name} (agent)` : a.name }))}
              onChange={(e) => updateTask(task.id, { assignee: e.target.value || undefined }, `${task.id} given to ${ACTOR_BY_ID[e.target.value]?.name ?? "nobody"}`)}
              className="w-40"
            />
            <span className="text-muted-foreground">Priority</span>
            <span className="inline-flex items-center gap-1.5">
              <PriorityMark priority={task.priority} />
              {PRIORITY_TITLE[task.priority]}
            </span>
            <span className="text-muted-foreground">Updated</span>
            <span>{ago(task.updated)}</span>
          </div>
          {task.waiting && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 px-3 py-2.5 text-[13px]">
              <span className="mt-0.5 text-amber-700 dark:text-amber-400">{glyph(ICON.warn)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{owner?.name ?? "The agent"} is waiting for you</p>
                <p className="text-muted-foreground">{task.waiting}</p>
              </div>
            </div>
          )}
          <fieldset>
            <legend className="text-[13px] font-semibold">Acceptance criteria</legend>
            <div className="mt-2 flex flex-col gap-2">
              {task.criteria.map((cr) => (
                <Checkbox
                  key={cr.id}
                  label={cr.text}
                  checked={cr.done}
                  onChange={(e) => updateTask(task.id, { criteria: task.criteria.map((x) => (x.id === cr.id ? { ...x, done: e.target.checked } : x)) })}
                />
              ))}
            </div>
          </fieldset>
          {spec && (
            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 px-3 py-2.5">
              <span className="text-muted-foreground">{glyph(ICON.specs)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{spec.title}</p>
                <p className="text-[12px] text-muted-foreground">{spec.status === "approved" ? "Approved spec" : "Draft spec"}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  go("specs", { spec: spec.id });
                }}
              >
                Open spec
              </Button>
            </div>
          )}
          {owner && (
            <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <ActorMark actor={owner} />
              {owner.kind === "agent" ? `${owner.name} on ${owner.model}` : owner.name}
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}

/** The status word as a badge with its ring. */
export function StatusBadge({ task }: { task: Task }) {
  if (task.waiting)
    return (
      <Badge tone="warning" size="sm" icon={glyph(ICON.warn)}>
        Needs you
      </Badge>
    );
  const tone = { queued: "neutral", running: "accent", review: "warning", merged: "success" } as const;
  return (
    <Badge tone={tone[task.status]} size="sm" icon={<StatusIcon status={task.status} className="size-3 text-current" />}>
      {STATUS_TITLE[task.status]}
    </Badge>
  );
}
