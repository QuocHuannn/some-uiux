/**
 * Pure parts of the Projects App: the route and its hash, what every screen derives from the tasks (counts, health,
 * milestones, late work), the Planner's date move and the scripted standup and answers. No React.
 */
import type { GroundedCite, GroundedSentence, GroundedSource } from "@/components/ui/some-uiux/grounded-answer/grounded-answer";
import { formatDay, fromDay, knockOn, toDay, type GanttChange, type GanttItem } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline-utils";
import type { FilterField } from "@/components/ui/some-uiux/filter-chips";
import { AGENTS, ISSUES, LABELS, MILESTONES, PEOPLE, PLAN, PRIORITIES, PROJECTS, STAGES, TODAY, type NewIssue, type Priority, type Project, type Stage, type Task } from "./projects-app-data";

export { formatDay, fromDay, toDay };

/* ── Route ── */

export type Screen = "home" | "project" | "board" | "list" | "timeline" | "task" | "triage" | "team";

/** A screen, the project or task it shows, and the List's filter as text. */
export interface Route {
  screen: Screen;
  /** Project id for project, board, list and timeline; task id for task. */
  id?: string;
  /** The List's filter query (printFilter text). */
  q?: string;
}

const PROJECT_SCREENS: Screen[] = ["project", "board", "list", "timeline"];
export const isProjectScreen = (s: Screen) => PROJECT_SCREENS.includes(s);

/** "#/", "#/p/lockers/board", "#/p/lockers/list?q=status%3Atodo", "#/t/LKR-42", "#/triage", "#/team". */
export function toHash(route: Route): string {
  switch (route.screen) {
    case "home":
      return "#/";
    case "triage":
      return "#/triage";
    case "team":
      return "#/team";
    case "task":
      return `#/t/${route.id ?? ""}`;
    case "project":
      return `#/p/${route.id ?? ""}`;
    case "list":
      return `#/p/${route.id ?? ""}/list${route.q ? `?q=${encodeURIComponent(route.q)}` : ""}`;
    default:
      return `#/p/${route.id ?? ""}/${route.screen}`;
  }
}

/** The route a hash names, or null for one this app does not know. */
export function fromHash(hash: string): Route | null {
  const raw = hash.replace(/^#/, "");
  if (!raw.startsWith("/")) return null;
  const [path = "", query = ""] = raw.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(query).get("q") ?? undefined;
  if (parts.length === 0) return { screen: "home" };
  if (parts[0] === "triage") return { screen: "triage" };
  if (parts[0] === "team") return { screen: "team" };
  if (parts[0] === "t" && parts[1]) return { screen: "task", id: parts[1] };
  if (parts[0] === "p" && parts[1]) {
    const sub = parts[2];
    if (!sub) return { screen: "project", id: parts[1] };
    if (sub === "board" || sub === "timeline") return { screen: sub, id: parts[1] };
    if (sub === "list") return { screen: "list", id: parts[1], q: q || undefined };
  }
  return null;
}

export const sameRoute = (a: Route, b: Route) => a.screen === b.screen && (a.id ?? "") === (b.id ?? "") && (a.q ?? "") === (b.q ?? "");

/* ── Lookups ── */

export const stageTitle = (s: Stage) => STAGES.find((x) => x.id === s)?.title ?? s;
export const priorityTitle = (p: Priority) => PRIORITIES.find((x) => x.id === p)?.title ?? p;
export const projectOf = (id: string | undefined) => PROJECTS.find((p) => p.id === id);
export const milestoneOf = (id: string | undefined) => MILESTONES.find((m) => m.id === id);
export const milestonesOf = (project: string) => MILESTONES.filter((m) => m.project === project);
export const personOf = (id: string | undefined) => PEOPLE.find((p) => p.id === id);
export const agentOf = (id: string | undefined) => AGENTS.find((a) => a.id === id);
/** A person's or an agent's name, "Unassigned" for nobody. */
export const nameOf = (id: string | undefined) => personOf(id)?.name ?? agentOf(id)?.name ?? (id ? id : "Unassigned");
export const firstName = (id: string | undefined) => nameOf(id).split(" ")[0]!;
export const isOpen = (t: Task) => t.stage !== "done";
export const byRank = (a: Task, b: Task) => a.rank - b.rank;

/** Whole days from today to the day: 0 today, negative in the past. */
export const daysFrom = (iso: string, today = TODAY) => toDay(iso) - toDay(today);
/** Not done and its due day has passed. */
export const isLate = (t: Task, today = TODAY) => t.stage !== "done" && daysFrom(t.due, today) < 0;

/** "today", "tomorrow", "in 3 days", "yesterday", "4 days ago". */
export function relDay(iso: string, today = TODAY): string {
  const d = daysFrom(iso, today);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
export const word = (n: number) => WORDS[n] ?? String(n);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ── Milestones ── */

export type MilestoneStatus = "done" | "active" | "upcoming" | "late";

export interface MilestoneInfo {
  id: string;
  title: string;
  start: string;
  /** The last due day of its tasks. */
  due: string;
  total: number;
  done: number;
  open: number;
  state: MilestoneStatus;
}

/** Every milestone of a project with its dates, counts and state, in date order. The first unfinished one is active. */
export function milestoneInfo(project: string, tasks: Task[], today = TODAY): MilestoneInfo[] {
  const list = milestonesOf(project).map((m) => {
    const own = tasks.filter((t) => t.milestone === m.id);
    const done = own.filter((t) => t.stage === "done").length;
    const start = own.reduce((a, t) => (t.start < a ? t.start : a), own[0]?.start ?? today);
    const due = own.reduce((a, t) => (t.due > a ? t.due : a), own[0]?.due ?? today);
    return { id: m.id, title: m.title, start, due, total: own.length, done, open: own.length - done, state: "upcoming" as MilestoneStatus };
  });
  let active = false;
  for (const m of list) {
    if (m.total > 0 && m.open === 0) m.state = "done";
    else if (daysFrom(m.due, today) < 0) m.state = "late";
    else if (!active) {
      m.state = "active";
      active = true;
    }
  }
  return list;
}

/** The milestone that is due next (the active or a late one). */
export const nextMilestone = (project: string, tasks: Task[], today = TODAY) => milestoneInfo(project, tasks, today).find((m) => m.state === "active" || m.state === "late");

/* ── Project numbers ── */

export interface ProjectStats {
  total: number;
  open: number;
  done: number;
  late: Task[];
  blocked: Task[];
  review: Task[];
  progress: number;
}

export function projectStats(project: string, tasks: Task[], today = TODAY): ProjectStats {
  const own = tasks.filter((t) => t.project === project);
  const done = own.filter((t) => t.stage === "done").length;
  return {
    total: own.length,
    open: own.length - done,
    done,
    late: own.filter((t) => isLate(t, today)).sort((a, b) => a.due.localeCompare(b.due)),
    blocked: own.filter((t) => t.stage === "blocked"),
    review: own.filter((t) => t.stage === "in-review"),
    progress: own.length ? done / own.length : 0,
  };
}

export const HEALTH: Record<Project["health"], { label: string; tone: "success" | "warning" | "danger" }> = {
  "on-track": { label: "On track", tone: "success" },
  "at-risk": { label: "At risk", tone: "warning" },
  "off-track": { label: "Off track", tone: "danger" },
};

/* ── Gantt and the Planner's date move ── */

export function toGantt(tasks: Task[], who: (id: string | undefined) => GanttItem["owner"]): GanttItem[] {
  return tasks.map((t) => ({
    id: t.id,
    title: t.title,
    start: t.start,
    end: t.due,
    group: t.milestone,
    status: t.stage === "done" ? "done" : t.stage === "in-progress" || t.stage === "in-review" ? "in_progress" : t.stage === "blocked" ? "waiting" : "planned",
    owner: who(t.owner),
    deps: t.after,
  }));
}

export interface DateChange {
  id: string;
  title: string;
  /** "task" or the milestone it is. */
  kind: "task" | "milestone";
  from: { start: string; end: string };
  to: { start: string; end: string };
}

export interface Plan {
  changes: GanttChange[];
  /** Every task and milestone that moves, old and new dates. */
  moves: DateChange[];
  milestone?: { title: string; from: string; to: string };
  /** The milestone after it, if it holds. */
  holds?: { title: string; due: string };
}

/** The Planner's move on the current tasks: the root to its new span, and what waits on it by knock-on. Empty once it fits. */
export function planFor(tasks: Task[]): Plan {
  const own = tasks.filter((t) => t.project === PLAN.project);
  const items = toGantt(own, () => undefined);
  const root = own.find((t) => t.id === PLAN.root);
  if (!root || root.stage === "done" || toDay(root.start) >= toDay(PLAN.start)) return { changes: [], moves: [] };
  const changes = knockOn(items, PLAN.root, { start: PLAN.start, end: PLAN.end });
  const moves: DateChange[] = changes.map((c) => {
    const o = own.find((t) => t.id === c.id)!;
    return { id: c.id, title: o.title, kind: "task", from: { start: o.start, end: o.due }, to: { start: c.start, end: c.end } };
  });
  const after = applyPlan(tasks, changes);
  const before = milestoneInfo(PLAN.project, tasks).find((m) => m.id === PLAN.milestone);
  const next = milestoneInfo(PLAN.project, after);
  const moved = next.find((m) => m.id === PLAN.milestone);
  const i = next.findIndex((m) => m.id === PLAN.milestone);
  const following = next[i + 1];
  const followingBefore = milestoneInfo(PLAN.project, tasks)[i + 1];
  const milestone = before && moved && before.due !== moved.due ? { title: moved.title, from: before.due, to: moved.due } : undefined;
  if (milestone) moves.push({ id: PLAN.milestone, title: milestone.title, kind: "milestone", from: { start: before!.start, end: milestone.from }, to: { start: moved!.start, end: milestone.to } });
  const holds = following && followingBefore && following.due === followingBefore.due ? { title: following.title, due: following.due } : undefined;
  return { changes, moves, milestone, holds };
}

export function applyPlan(tasks: Task[], changes: GanttChange[]): Task[] {
  const by = new Map(changes.map((c) => [c.id, c]));
  return tasks.map((t) => {
    const c = by.get(t.id);
    return c ? { ...t, start: c.start, due: c.end } : t;
  });
}

/** The title of the Planner's request: "Move Pilot at two branches from Dec 11 to Dec 14". */
export function planTitle(plan: Plan): string {
  if (plan.milestone) return `Move ${plan.milestone.title} from ${formatDay(plan.milestone.from)} to ${formatDay(plan.milestone.to)}`;
  return `Move ${plural(plan.moves.length, "task")}`;
}

/** Why, in sentences, from the numbers. */
export function planReason(tasks: Task[], plan: Plan): string {
  const root = tasks.find((t) => t.id === PLAN.root);
  if (!root) return "";
  const late = toDay(PLAN.delivery) - toDay(root.start);
  const knock = plan.moves.filter((m) => m.kind === "task" && m.id !== PLAN.root).length;
  const lead = `The vendor delivers the Elm Street lockers on ${formatDay(PLAN.delivery)}, ${word(late).toLowerCase()} ${late === 1 ? "day" : "days"} after the install date, and the install takes a day.`;
  const rest = `${word(knock)} ${knock === 1 ? "task" : "tasks"} after it move with it.`;
  const hold = plan.holds ? ` ${plan.holds.title} on ${formatDay(plan.holds.due)} still holds.` : "";
  return `${lead} ${rest}${hold}`;
}

/* ── Filters ── */

/** The List's filter fields. Option ids are words so the query reads well: status:todo,in-progress owner:mara due<2026-12-05. */
export function filterFields(project: string): FilterField[] {
  return [
    { id: "status", label: "Status", type: "enum", plural: "statuses", options: STAGES.map((s) => ({ value: s.id, label: s.title })) },
    {
      id: "owner",
      label: "Owner",
      type: "enum",
      plural: "people",
      nullable: true,
      options: [...PEOPLE.map((p) => ({ value: p.id, label: p.name, keywords: p.email })), ...AGENTS.map((a) => ({ value: a.id, label: a.name }))],
    },
    { id: "milestone", label: "Milestone", type: "enum", plural: "milestones", options: milestonesOf(project).map((m) => ({ value: m.id, label: m.title })) },
    {
      id: "priority",
      label: "Priority",
      type: "ordinal",
      plural: "priorities",
      options: (["low", "medium", "high", "urgent"] as Priority[]).map((p) => ({ value: p, label: priorityTitle(p) })),
    },
    { id: "labels", label: "Labels", type: "multi", options: LABELS.map((l) => ({ value: l, label: l })) },
    { id: "due", label: "Due", type: "date", ops: ["before", "after", "between"] },
  ];
}

/** What a task holds for one filter field. */
export function cellOf(t: Task, field: string): string | readonly string[] | undefined {
  switch (field) {
    case "status":
      return t.stage;
    case "owner":
      return t.owner;
    case "milestone":
      return t.milestone;
    case "priority":
      return t.priority === "none" ? undefined : t.priority;
    case "labels":
      return t.labels;
    case "due":
      return t.due;
    default:
      return undefined;
  }
}

/* ── Scripted standup and answers ── */

export interface Answer {
  sentences: GroundedSentence[];
  sources: GroundedSource[];
}

const source = (t: Task): GroundedSource => ({ id: t.id, title: `${t.id} ${t.title}`, url: `#/t/${t.id}`, site: isLate(t) && t.stage === "todo" ? "To do, overdue" : stageTitle(t.stage), snippet: `${nameOf(t.owner)} · due ${formatDay(t.due)}` });

/** The morning standup of a project, written from its tasks: what waits for review, what is due soon, what is blocked, what is late, and what the agents have ready. */
export function scriptStandup(project: string, tasks: Task[], issues: NewIssue[] = ISSUES, today = TODAY): Answer {
  const own = tasks.filter((t) => t.project === project).sort(byRank);
  const sentences: GroundedSentence[] = [];
  const used = new Map<string, Task>();
  const cite = (...ts: Task[]): GroundedCite[] => ts.map((t) => (used.set(t.id, t), { source: t.id, quote: `${t.title}. ${stageTitle(t.stage)}, ${nameOf(t.owner)}, due ${formatDay(t.due)}.` }));
  let n = 0;
  const push = (text: string, cites?: GroundedCite[], paragraph = false) => sentences.push({ id: `s${++n}`, text, cites, paragraph });

  for (const t of own.filter((x) => x.stage === "in-review").slice(0, 2)) push(`${t.title} from ${firstName(t.owner)} is waiting for review.`, cite(t));
  const soon = own.filter((t) => t.stage === "in-progress" && daysFrom(t.due, today) >= 0 && daysFrom(t.due, today) <= 2).sort((a, b) => a.due.localeCompare(b.due));
  if (soon.length)
    push(
      `Due in the next two days: ${soon
        .slice(0, 3)
        .map((t) => `${t.title.charAt(0).toLowerCase()}${t.title.slice(1)} (${firstName(t.owner)}, ${formatDay(t.due)})`)
        .join("; ")}.`,
      cite(...soon.slice(0, 3)),
    );
  const moving = own.filter((t) => t.stage === "in-progress" && !soon.includes(t)).sort((a, b) => a.due.localeCompare(b.due));
  if (moving.length && sentences.length < 2)
    push(
      `Also moving: ${moving
        .slice(0, 2)
        .map((t) => `${t.title.charAt(0).toLowerCase()}${t.title.slice(1)} (${firstName(t.owner)}, due ${formatDay(t.due)})`)
        .join("; ")}.`,
      cite(...moving.slice(0, 2)),
    );
  const blocked = own.filter((t) => t.stage === "blocked");
  blocked.slice(0, 2).forEach((t, i) => {
    const on = (t.after ?? []).map((id) => own.find((x) => x.id === id)).filter((x): x is Task => !!x && x.stage !== "done");
    push(`${firstName(t.owner)} is blocked on ${t.title.charAt(0).toLowerCase()}${t.title.slice(1)}${on.length ? ` until ${on.map((x) => x.id).join(" and ")} lands` : ""}.`, cite(t, ...on), i === 0);
  });
  const late = own.filter((t) => isLate(t, today) && t.stage === "todo");
  if (late.length) push(`${word(late.length)} ${late.length === 1 ? "task is" : "tasks are"} past due and not started: ${late.map((t) => t.title.charAt(0).toLowerCase() + t.title.slice(1)).join("; ")}.`, cite(...late), !blocked.length);
  const waiting = issues.filter((i) => i.proposal.project === project).length;
  if (waiting) push(`Sorter has ${waiting} new ${waiting === 1 ? "issue" : "issues"} ready for you to approve.`);
  if (!sentences.length) push("Nothing is blocked, late or waiting for review. Every open task is moving.");
  return { sentences, sources: [...used.values()].map(source) };
}

/** A scripted answer from the tasks: the ones whose words match the question best, each cited. */
export function scriptAnswer(question: string, project: string | undefined, tasks: Task[], today = TODAY): Answer {
  const words = question
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  const pool = tasks.filter((t) => !project || t.project === project);
  const scored = pool
    .map((t) => {
      const hay = `${t.id} ${t.title} ${nameOf(t.owner)} ${stageTitle(t.stage)} ${milestoneOf(t.milestone)?.title ?? ""} ${t.labels.join(" ")}`.toLowerCase();
      const late = /late|overdue|behind/.test(question.toLowerCase()) && isLate(t, today) ? 2 : 0;
      const block = /block/.test(question.toLowerCase()) && t.stage === "blocked" ? 2 : 0;
      return { t, score: words.filter((w) => hay.includes(w)).length + late + block };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.t.rank - b.t.rank)
    .slice(0, 3)
    .map((x) => x.t);
  const where = project ? projectOf(project)?.name : "your projects";
  if (!scored.length) return { sentences: [{ id: "a1", text: `Nothing in ${where} matches that. Try a person, a milestone or a word from a task title.` }], sources: [] };
  const sentences: GroundedSentence[] = [{ id: "a0", text: `${word(scored.length)} ${scored.length === 1 ? "task" : "tasks"} in ${where} ${scored.length === 1 ? "matches" : "match"}.` }];
  scored.forEach((t, i) =>
    sentences.push({
      id: `a${i + 1}`,
      text: `${t.id}, ${t.title.charAt(0).toLowerCase()}${t.title.slice(1)}, is ${stageTitle(t.stage).toLowerCase()} with ${nameOf(t.owner)}, due ${formatDay(t.due)}${isLate(t, today) ? ", and it is late" : ""}.`,
      cites: [{ source: t.id }],
    }),
  );
  return { sentences, sources: scored.map(source) };
}

const STOP = new Set("the and for with what who whats which when where how are was is this that does did into from about any our your there their has have will".split(" "));

/** The Planner's reply in a task thread, from the task and its neighbours. Sources are task ids. */
export function scriptPlannerReply(task: Task, tasks: Task[], today = TODAY): { body: string; sources: string[] } {
  const waitsOn = (task.after ?? []).map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t && t.stage !== "done");
  const waiting = tasks.filter((t) => t.after?.includes(task.id) && t.stage !== "done");
  const m = milestoneInfo(task.project, tasks, today).find((x) => x.id === task.milestone);
  const sources: string[] = [];
  const ref = (t: Task) => {
    sources.push(t.id);
    return `[${sources.length}]`;
  };
  const parts: string[] = [];
  parts.push(`${task.id} is ${stageTitle(task.stage).toLowerCase()}, due ${formatDay(task.due)} (${relDay(task.due, today)}).`);
  if (waitsOn.length) parts.push(`It waits on ${waitsOn.map((t) => `${t.id} ${ref(t)}`).join(" and ")}.`);
  if (waiting.length) parts.push(`${waiting.map((t) => `${t.id} ${ref(t)}`).join(" and ")} ${waiting.length === 1 ? "waits" : "wait"} on it, so a day late here moves ${waiting.length === 1 ? "that" : "those"} too.`);
  if (m) parts.push(`${m.title} has ${plural(m.open, "open task")} and is due ${formatDay(m.due)}.`);
  if (!waitsOn.length && !waiting.length) parts.push("Nothing else waits on it, so its date can move without knock-on.");
  return { body: parts.join(" "), sources };
}

/** The next free id in a project: "LKR-60". */
export function nextId(project: string, tasks: Task[]): string {
  const key = projectOf(project)?.key ?? "NEW";
  const max = Math.max(0, ...tasks.filter((t) => t.id.startsWith(`${key}-`)).map((t) => Number(t.id.split("-")[1]) || 0));
  return `${key}-${max + 1}`;
}

/** Waits `ms`, or rejects with an AbortError as soon as the signal aborts: the think time of a scripted agent. */
export function pause(ms: number, signal: AbortSignal): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const id = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(id);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

/** The day `n` days after today. */
export const dayAfter = (n: number, today = TODAY) => fromDay(toDay(today) + n);
