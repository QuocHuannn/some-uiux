"use client";

/** Shared pieces of the Projects App: the app context every screen reads, glyphs, status rings, faces and panels. */
import { createContext, useContext, type ReactNode } from "react";
import type { ApprovalDecision } from "@/lib/some-uiux/types";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SparkGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import type { KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-types";
import type { CommentAuthor } from "@/components/ui/some-uiux/agent-comment-thread/agent-comment-thread";
import { AGENTS, PEOPLE, type NewIssue, type Priority, type Proposal, type Stage, type Task } from "./projects-app-data";
import { agentOf, nameOf, projectOf, toHash, type Answer, type DateChange, type Plan, type Route } from "./projects-app-utils";

/* ── Handlers and context ── */

export interface ProjectsAppHandlers {
  /** New task, or an approved triage proposal. */
  onCreateTask?: (task: Task) => void | Promise<void>;
  /** A field, a stage, a position or dates changed. */
  onUpdateTask?: (id: string, patch: Partial<Task>) => void | Promise<void>;
  /** A comment was posted. */
  onComment?: (task: Task, body: string) => void | Promise<void>;
  /** The Planner's date move was approved: every task and milestone that moves, old and new dates. */
  onApproveDates?: (changes: DateChange[]) => void | Promise<void>;
  /** Ask a project (or every project). A source whose url is a #/ route opens that screen. */
  onAsk?: (question: string, project: string | undefined, signal: AbortSignal) => Promise<Answer>;
  /** Write the standup of a project. */
  onStandup?: (project: string, signal: AbortSignal) => Promise<Answer>;
}

export interface AppCtx {
  tasks: Task[];
  issues: NewIssue[];
  route: Route;
  go: (route: Route) => void;
  faces: Record<string, string>;
  /** Changes one task, writes a line in its history and calls onUpdateTask. */
  update: (id: string, patch: Partial<Task>, event?: string) => void;
  /** Replaces the order and stages of many tasks at once (a board drop, a list reorder), with Undo. */
  reorder: (next: Task[], message: string, changed: { id: string; patch: Partial<Task> }[]) => void;
  /** Adds a comment to a task's thread: yours by default (and onComment runs), or an agent's reply with the tasks it cites. */
  comment: (task: Task, body: string, author?: string, sources?: string[]) => void;
  /** People and agents, for boards, pickers and threads. */
  people: KanbanPerson[];
  authors: { people: CommentAuthor[]; agents: CommentAuthor[] };
  /** The Planner's pending move (empty once it fits or was decided). */
  plan: Plan;
  decision: { decision?: ApprovalDecision; decidedAt?: number; title?: string };
  decide: (d: ApprovalDecision) => void;
  approveIssue: (issue: NewIssue) => Task;
  dismissIssue: (issue: NewIssue) => void;
  editProposal: (id: string, proposal: Proposal) => void;
  handlers: ProjectsAppHandlers;
  /** Phone width: under 768px. */
  compact: boolean;
  named: (s: string) => string;
  newTask: (project?: string, milestone?: string) => void;
  /** Adds a task (quick add on the board) and calls onCreateTask. */
  create: (task: Task) => void;
}

export const Ctx = createContext<AppCtx | null>(null);

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("Projects App screens render inside ProjectsAppTemplate");
  return c;
}

/* ── Glyphs ── */

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 flex-none", className)}>
    <path d={d} />
  </svg>
);

export const ICON = {
  home: "M2.75 7L8 2.75 13.25 7v6.25H2.75z",
  triage: "M2.75 9.5l1.5-6h7.5l1.5 6v3.75H2.75zM2.75 9.5h3l.75 1.5h3l.75-1.5h3",
  team: "M6 7.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13.25c0-2.2 1.8-3.75 4-3.75s4 1.55 4 3.75M10.5 3a2 2 0 0 1 0 4M12 9.75c1.25.45 2 1.6 2 3.5",
  plus: "M8 3v10M3 8h10",
  spark: "M8 2.75l1.4 3.85L13.25 8l-3.85 1.4L8 13.25 6.6 9.4 2.75 8l3.85-1.4z",
  arrow: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  calendar: "M2.75 4h10.5v9.25H2.75zM2.75 7h10.5M5.5 2.5v2.5M10.5 2.5v2.5",
  comment: "M2.75 3.25h10.5v7.5H6.5l-3.75 2.5z",
  bell: "M4 10.5V7a4 4 0 0 1 8 0v3.5l1.25 1.75H2.75zM6.5 13.75h3",
  list: "M5.5 4.5h7.5M5.5 8h7.5M5.5 11.5h7.5M3 4.5h.01M3 8h.01M3 11.5h.01",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3",
  open: "M9.5 2.75h3.75V6.5M13.25 2.75 8 8M11 9.5v3.75H2.75V5H6.5",
};

/** The ring before a task: empty to do, half in progress, a dot in review, a bar when blocked, a check when done. */
export function StageIcon({ stage, className }: { stage: Stage; className?: string }) {
  const c = cn("size-3.5 flex-none", className);
  switch (stage) {
    case "todo":
      return (
        <svg viewBox="0 0 14 14" aria-hidden="true" className={cn(c, "text-muted-foreground")}>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "in-progress":
      return (
        <svg viewBox="0 0 14 14" aria-hidden="true" className={cn(c, "text-sky-600 dark:text-sky-400")}>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
        </svg>
      );
    case "in-review":
      return (
        <svg viewBox="0 0 14 14" aria-hidden="true" className={cn(c, "text-amber-600 dark:text-amber-400")}>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 3.5a3.5 3.5 0 1 1-3.5 3.5H7z" fill="currentColor" />
        </svg>
      );
    case "blocked":
      return (
        <svg viewBox="0 0 14 14" aria-hidden="true" className={cn(c, "text-red-600 dark:text-red-400")}>
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4.25 7h5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 14 14" aria-hidden="true" className={cn(c, "text-emerald-600 dark:text-emerald-400")}>
          <circle cx="7" cy="7" r="6.25" fill="currentColor" />
          <path d="M4.5 7.2 6.2 8.8 9.5 5.3" fill="none" stroke="var(--background)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

/** Three bars, as many filled as the priority is high; urgent is a red square with a bang. */
export function PriorityIcon({ priority, className }: { priority: Priority; className?: string }) {
  if (priority === "urgent")
    return (
      <svg viewBox="0 0 14 14" aria-hidden="true" className={cn("size-3.5 flex-none text-red-600 dark:text-red-400", className)}>
        <rect x="1.5" y="1.5" width="11" height="11" rx="3" fill="currentColor" />
        <path d="M7 4.25v3.5M7 9.6v.15" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  const on = priority === "high" ? 3 : priority === "medium" ? 2 : priority === "low" ? 1 : 0;
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" className={cn("size-3.5 flex-none text-foreground", className)}>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={2 + i * 3.75} y={9 - i * 3} width="2.5" height={3.5 + i * 3} rx=".75" fill="currentColor" opacity={i < on ? 0.85 : 0.2} />
      ))}
    </svg>
  );
}

/** A person's face (from `faces`, else initials) or an agent's mark. */
export function Face({ id, size = "xs", className, decorative = true }: { id: string | undefined; size?: "xs" | "sm" | "md"; className?: string; decorative?: boolean }) {
  const { faces } = useApp();
  const agent = agentOf(id);
  if (agent)
    return (
      <Avatar
        label={`${agent.name}, agent`}
        icon={<SparkGlyph />}
        hue="#6366f1"
        size={size}
        shape="circle"
        decorative={decorative}
        className={className}
      />
    );
  if (!id) return <span aria-hidden={decorative || undefined} className={cn("inline-block flex-none rounded-full border border-dashed border-foreground/25", size === "xs" ? "size-5" : size === "sm" ? "size-6" : "size-8", className)} />;
  return <Avatar label={nameOf(id)} src={faces[id]} size={size} shape="circle" decorative={decorative} className={className} />;
}

/** Everyone who can own a task: people with their faces, then the agents. */
export function kanbanPeople(faces: Record<string, string>): KanbanPerson[] {
  return [...PEOPLE.map((p) => ({ id: p.id, name: p.name, kind: "person" as const, avatar: faces[p.id] })), ...AGENTS.map((a) => ({ id: a.id, name: a.name, kind: "agent" as const, model: a.model, icon: <SparkGlyph /> }))];
}

export function commentAuthors(faces: Record<string, string>): { people: CommentAuthor[]; agents: CommentAuthor[] } {
  return {
    people: PEOPLE.map((p) => ({ id: p.id, name: p.name, avatar: faces[p.id] })),
    agents: AGENTS.map((a) => ({ id: a.id, name: a.name, kind: "agent", role: a.does.split(" ").slice(0, 3).join(" "), icon: <SparkGlyph /> })),
  };
}

/** The tinted square of a project. */
export function ProjectMark({ project, size = 16 }: { project: string; size?: number }) {
  const p = projectOf(project);
  const tone: Record<string, string> = {
    lockers: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300",
    renewal: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    events: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    kiosks: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  };
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center rounded-[5px]", tone[project] ?? "bg-muted text-muted-foreground")} style={{ width: size, height: size }}>
      {p && glyph(p.glyph, size > 20 ? "size-4" : "size-3")}
    </span>
  );
}

/** A card with a header row: title, an optional count, and something at the end. */
export function Panel({ title, count, aside, children, className, bodyClassName, labelledBy }: { title: ReactNode; count?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; labelledBy?: string }) {
  return (
    <section aria-labelledby={labelledBy} className={cn("min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex min-h-12 items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
        <h2 id={labelledBy} className="flex min-w-0 items-baseline gap-2 text-[14px] font-semibold">
          {title}
          {count !== undefined && <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{count}</span>}
        </h2>
        {aside}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** A route as a link: a real href (so it opens in a new tab), routed in the app on a plain click. */
export function RouteLink({ to, children, className, ...rest }: { to: Route; children: ReactNode; className?: string; "aria-label"?: string; "aria-current"?: "page" }) {
  const { go } = useApp();
  return (
    <a
      href={hrefOf(to)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
      className={cn("rounded-[4px]", focusRing, className)}
      {...rest}
    >
      {children}
    </a>
  );
}

export const hrefOf = (r: Route) => toHash(r);

/** A small link-styled header action. */
export const linkAction = cn("rounded-md px-1.5 py-0.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground", focusRing);

/** The id chip of a task: "LKR-42". */
export function TaskKey({ id, className }: { id: string; className?: string }) {
  return <span className={cn("font-mono text-[11.5px] text-muted-foreground tabular-nums", className)}>{id}</span>;
}
