import { formatDay, formatRange, knockOn, lateDays, toDay, fromDay, type GanttChange, type GanttItem, type GanttOwner } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline-utils";
import { AGENTS, PEOPLE, PLAN, type Agent, type ItemStatus, type Owner, type Person, type WorkItem } from "./project-work-items-data";

export { formatDay, formatRange, lateDays, toDay, fromDay };

export type View = "timeline" | "table" | "list" | "calendar";
export type Screen = View | "proposal";

export interface Who {
  kind: "person" | "agent" | "none";
  /** "Mara Lind", "Nova · Ops" or "Unassigned". */
  name: string;
  /** Agent name or person name without the role. */
  first: string;
  role?: string;
  avatar?: string;
  model?: string;
}

export function resolveOwner(owner: Owner | undefined, people: Person[] = PEOPLE, agents: Agent[] = AGENTS): Who {
  if (!owner) return { kind: "none", name: "Unassigned", first: "Unassigned" };
  if ("person" in owner) {
    const p = people.find((x) => x.id === owner.person);
    return { kind: "person", name: p?.name ?? owner.person, first: p?.name ?? owner.person, avatar: p?.avatar };
  }
  const a = agents.find((x) => x.id === owner.agent);
  const role = owner.role ?? a?.role;
  return { kind: "agent", name: `${a?.name ?? owner.agent}${role ? ` · ${role}` : ""}`, first: a?.name ?? owner.agent, role, model: a?.model };
}

export function toGantt(items: WorkItem[], today: string): GanttItem[] {
  return items.map((i) => {
    const who = resolveOwner(i.owner);
    const owner: GanttOwner | undefined = i.owner ? { name: who.name, kind: who.kind === "agent" ? "agent" : "person", model: who.model, src: who.avatar } : undefined;
    const late = lateDays({ ...i, status: i.status === "progress" ? "in_progress" : i.status } as GanttItem, today) > 0;
    return {
      id: i.id,
      title: i.title,
      start: i.start,
      end: i.end,
      group: i.group,
      status: i.status === "progress" ? "in_progress" : i.status,
      owner,
      // A late bar draws no fill: it is amber and says how many days it is over.
      progress: i.progress != null && !late ? i.progress / 100 : undefined,
      deps: i.after,
      milestone: i.milestone,
      icon: i.emoji,
    };
  });
}

/** Days an item runs past its end up to today; 0 when done, on time or a milestone. */
export function lateOf(item: WorkItem, today: string): number {
  if (item.status === "done" || item.milestone) return 0;
  return Math.max(0, toDay(today) - toDay(item.end));
}

export type Tone = "neutral" | "info" | "success" | "danger";

export function statusOf(item: WorkItem, today: string): { tone: Tone; label: string; late: number } {
  const late = lateOf(item, today);
  if (late > 0) return { tone: "danger", label: `${late}d over`, late };
  if (item.status === "done") return { tone: "success", label: "Done", late };
  if (item.status === "progress") return { tone: "info", label: "In progress", late };
  if (item.status === "running") return { tone: "info", label: "Running", late };
  return { tone: "neutral", label: item.milestone ? formatDay(item.start) : "Planned", late };
}

export const TRACK_COLOR: Record<ItemStatus | "late", string> = {
  done: "bg-emerald-500",
  late: "bg-amber-500",
  progress: "bg-sky-500",
  running: "bg-sky-500",
  planned: "bg-foreground/25",
};

export function lengthOf(item: WorkItem): number {
  return item.milestone ? 0 : toDay(item.end) - toDay(item.start) + 1;
}

/** The first item that waits on this one. */
export function nextOf(items: WorkItem[], id: string): WorkItem | undefined {
  return items.filter((i) => i.after?.includes(id)).sort((a, b) => toDay(a.start) - toDay(b.start))[0];
}

export interface Shift {
  id: string;
  title: string;
  from: { start: string; end: string };
  to: { start: string; end: string };
  days: number;
}

/** The Planner's plan: the late item gets `extend` more days and everything that waits on it moves with knockOn. */
export function planFor(items: WorkItem[], today: string): { changes: GanttChange[]; shifts: Shift[] } {
  const g = toGantt(items, today);
  const root = g.find((i) => i.id === PLAN.item);
  if (!root) return { changes: [], shifts: [] };
  const changes = knockOn(g, root.id, { start: root.start, end: fromDay(toDay(root.end) + PLAN.extend) });
  const shifts = changes.map((c) => {
    const o = items.find((i) => i.id === c.id)!;
    return { id: c.id, title: o.title, from: { start: o.start, end: o.end }, to: { start: c.start, end: c.end }, days: toDay(c.end) - toDay(o.end) };
  });
  return { changes, shifts };
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const word = (n: number) => WORDS[n] ?? String(n);

/** The reason line under the plan's title, from the numbers. */
export function planReason(items: WorkItem[], shifts: Shift[], today: string): string {
  const root = items.find((i) => i.id === PLAN.item);
  const late = root ? lateOf(root, today) : 0;
  const waiting = shifts.length - 1;
  const by = Math.max(...shifts.map((s) => s.days), 0);
  const launch = items.find((i) => i.milestone);
  const holds = launch ? !shifts.some((s) => s.id === launch.id) : true;
  return `${PLAN.item} is ${late} ${late === 1 ? "day" : "days"} over and ${word(waiting)} ${waiting === 1 ? "item waits" : "items wait"} on it. Moving the ${word(shifts.length)} of them by ${by} days ${holds && launch ? `keeps the launch on ${formatDay(launch.start)}` : "moves the launch"}.`;
}

/** "Launch holds on Feb 25. QA still starts Feb 17." */
export function planOutcome(items: WorkItem[], shifts: Shift[]): string {
  const launch = items.find((i) => i.milestone);
  if (!launch) return "";
  const moved = shifts.find((s) => s.id === launch.id);
  const head = moved ? `Launch moves to ${formatDay(moved.to.start)}.` : `Launch holds on ${formatDay(launch.start)}.`;
  const gate = launch.after?.[0] ? items.find((i) => i.id === launch.after![0]) : undefined;
  const gateShift = gate && shifts.find((s) => s.id === gate.id);
  return gate ? `${head} ${gate.short ?? gate.title} ${gateShift ? "now" : "still"} starts ${formatDay(gateShift ? gateShift.to.start : gate.start)}.` : head;
}

/** The six weeks that show a month, Monday first. */
export function monthGrid(year: number, month: number): number[] {
  const first = toDay(`${year}-${String(month + 1).padStart(2, "0")}-01`);
  const dow = (new Date(first * 86_400_000).getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => first - dow + i);
}
