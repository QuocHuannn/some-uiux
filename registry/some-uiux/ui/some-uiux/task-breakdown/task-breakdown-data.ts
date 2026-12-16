/** @registry part-of="task-breakdown" */
/* Types, the working-day schedule and the sample plan for TaskBreakdown. Pure: no React, no clock. */

export interface PlanTask {
  id: string;
  title: string;
  /** Working days, in steps of 0.5. */
  estimate: number;
  owner?: string;
  /** Ids of tasks that must finish first. */
  after: string[];
}

/** The fields a rewrite may change. */
export type TaskPatch = Partial<Pick<PlanTask, "title" | "estimate" | "owner" | "after">>;

/** What a rewrite is asked about: the task, the goal and the whole plan around it. */
export interface TaskRewrite {
  task: PlanTask;
  goal: string;
  plan: PlanTask[];
}

export interface PlanPerson {
  id: string;
  name: string;
  avatar?: string;
}

export interface IssueRef {
  key: string;
  url: string;
}

export interface ScheduledTask {
  id: string;
  /** Working days from the plan's first day, half-day precision. */
  start: number;
  end: number;
  /** On the longest chain of dependencies: any slip moves the ship date. */
  critical: boolean;
}

export interface PlanSchedule {
  tasks: Record<string, ScheduledTask>;
  /** Working days until the last task ends. */
  length: number;
  /** The sum of every estimate. */
  effort: number;
  /** ISO day the last task ends on. */
  shipDate: string;
  /** Working days between the ship date and the deadline: positive is spare, negative is late. */
  spare: number;
  /** Working days from the start to the deadline, inclusive. */
  window: number;
}

const DAY = 86_400_000;
const toUtc = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const isWeekend = (t: number) => {
  const d = new Date(t).getUTCDay();
  return d === 0 || d === 6;
};

/** The ISO day `n` whole working days after `start` (0 is the start itself, moved off a weekend). */
export function addWorkdays(start: string, n: number): string {
  let t = toUtc(start);
  while (isWeekend(t)) t += DAY;
  for (let left = Math.max(0, Math.floor(n)); left > 0; ) {
    t += DAY;
    if (!isWeekend(t)) left--;
  }
  return new Date(t).toISOString().slice(0, 10);
}

/** Working days from `start` to `end`, both included. 0 when the end comes first. */
export function workdaysBetween(start: string, end: string): number {
  let n = 0;
  for (let t = toUtc(start), last = toUtc(end); t <= last; t += DAY) if (!isWeekend(t)) n++;
  return n;
}

/** "Feb 16". */
export const shortDate = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(toUtc(iso));

/** "1d", "2.5d". */
export const days = (n: number) => `${Number(n.toFixed(1))}d`;

/**
 * Earliest start for every task from its dependencies (tasks run in parallel otherwise), the ship date, the effort and
 * the slack against the deadline. Unknown ids are ignored and a dependency cycle is cut where it closes.
 */
export function schedulePlan(tasks: readonly PlanTask[], startDate: string, deadline: string): PlanSchedule {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const end = new Map<string, number>();
  const start = new Map<string, number>();
  const visiting = new Set<string>();
  const finish = (id: string): number => {
    const known = end.get(id);
    if (known !== undefined) return known;
    const t = byId.get(id);
    if (!t || visiting.has(id)) return 0;
    visiting.add(id);
    const s = Math.max(0, ...t.after.filter((d) => byId.has(d)).map(finish));
    visiting.delete(id);
    start.set(id, s);
    end.set(id, s + t.estimate);
    return s + t.estimate;
  };
  tasks.forEach((t) => finish(t.id));
  const length = Math.max(0, ...end.values());
  // Walk back from the tasks that end last through the dependencies that end exactly when each one starts.
  const critical = new Set<string>();
  const mark = (id: string) => {
    if (critical.has(id)) return;
    critical.add(id);
    const t = byId.get(id);
    const s = start.get(id) ?? 0;
    t?.after.forEach((d) => {
      if (Math.abs((end.get(d) ?? -1) - s) < 1e-9) mark(d);
    });
  };
  if (length > 0) tasks.forEach((t) => Math.abs((end.get(t.id) ?? 0) - length) < 1e-9 && mark(t.id));
  const window = workdaysBetween(startDate, deadline);
  const lastDay = Math.max(1, Math.ceil(length - 1e-9));
  return {
    tasks: Object.fromEntries(tasks.map((t) => [t.id, { id: t.id, start: start.get(t.id) ?? 0, end: end.get(t.id) ?? t.estimate, critical: critical.has(t.id) }])),
    length,
    effort: tasks.reduce((sum, t) => sum + t.estimate, 0),
    shipDate: addWorkdays(startDate, lastDay - 1),
    spare: window - lastDay,
    window,
  };
}

/** Dependencies listed below their task, by position (1-based): the order says the task comes first when it cannot. */
export function outOfOrder(tasks: readonly PlanTask[]): Record<string, number[]> {
  const pos = new Map(tasks.map((t, i) => [t.id, i]));
  const out: Record<string, number[]> = {};
  tasks.forEach((t, i) => {
    const late = t.after.map((d) => pos.get(d)).filter((p): p is number => p !== undefined && p > i);
    if (late.length) out[t.id] = late.map((p) => p + 1).sort((a, b) => a - b);
  });
  return out;
}

/** Rounds to the nearest half day, between 0.5 and 60. */
export const clampEstimate = (n: number) => Math.min(60, Math.max(0.5, Math.round(n * 2) / 2));

/* ── Sample: a data export before an audit ── */

export const SAMPLE_GOAL = "Let customers export their data as CSV before the Feb 26 audit";
export const SAMPLE_START = "2027-02-08";
export const SAMPLE_DEADLINE = "2027-02-26";

export const SAMPLE_PEOPLE: PlanPerson[] = [
  { id: "mei", name: "Mei Tanaka" },
  { id: "arjun", name: "Arjun Mehta" },
  { id: "sofia", name: "Sofia Lindqvist" },
  { id: "lea", name: "Léa Martin" },
];

export const SAMPLE_TASKS: PlanTask[] = [
  { id: "t1", title: "Agree on which tables and columns go in the file", estimate: 1, owner: "mei", after: [] },
  { id: "t2", title: "Build the export job with a size limit per workspace", estimate: 3, owner: "arjun", after: ["t1"] },
  { id: "t3", title: "Add an Export button and a progress toast to settings", estimate: 2, owner: "sofia", after: ["t1"] },
  { id: "t4", title: "Email a download link that expires after seven days", estimate: 1.5, owner: "arjun", after: ["t2"] },
  { id: "t5", title: "Write the help article with a sample file", estimate: 1, owner: "lea", after: ["t3"] },
  { id: "t6", title: "Try the export on the five largest workspaces", estimate: 1, owner: "mei", after: ["t3", "t4"] },
];

/** What the simulated rewrite turns each sample task into, in turn. */
export const SAMPLE_REWRITES: Record<string, TaskPatch[]> = {
  t1: [{ title: "List the tables, columns and redactions the file must cover", estimate: 1.5 }],
  t2: [{ title: "Run the export as a background job that resumes after a crash", estimate: 4 }],
  t3: [{ title: "Put Export in settings with a status that survives a reload", estimate: 2.5 }],
  t4: [{ title: "Send a signed download link and expire it after a week", estimate: 1 }],
  t5: [{ title: "Publish a help page and a short changelog note", estimate: 0.5 }],
  t6: [{ title: "Time the export on the largest workspaces and fix the slowest step", estimate: 2 }],
};
