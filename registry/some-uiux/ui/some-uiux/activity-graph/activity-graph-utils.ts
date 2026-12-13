/**
 * Pure helpers for Activity Graph: who is on which task now, which agents help them, and how the touched tasks group.
 * No React, safe to run on a server or in a test.
 */

export type ActivityRange = "15m" | "1h" | "today";

export interface ActivityActor {
  id: string;
  name: string;
  /** People get a row each; agents show as the helper on a task or working on their own. */
  kind: "person" | "agent";
  /** Letters for the avatar. Default: taken from the name. */
  initials?: string;
  /** Photo for a person's avatar. */
  src?: string;
}

export interface ActivityObject {
  id: string;
  /** What it is ("issue", "spec"...): groupBy="kind" groups by it. */
  kind: string;
  label: string;
  /** Short id shown before the label, e.g. "AT-124". Default: the label. */
  short?: string;
  /** The project it belongs to: groupBy="group" (default) groups by it. */
  group?: string;
  /** Makes the task row a link. */
  href?: string;
}

export interface ActivityEvent {
  id: string;
  actorId: string;
  objectId: string;
  /** Epoch milliseconds. */
  at: number;
  verb?: string;
}

export type ActivityGroupBy = "group" | "kind" | ((object: ActivityObject) => string);

export const MINUTE = 60_000;
export const DEFAULT_CURRENT_WINDOW = 10 * MINUTE;
export const RANGE_LABEL: Record<ActivityRange, string> = { "15m": "15m", "1h": "1h", today: "Today" };

/** Where the window starts: 15 minutes or an hour before now, or local midnight of now's day. */
export function rangeStart(range: ActivityRange, now: number): number {
  if (range === "15m") return now - 15 * MINUTE;
  if (range === "1h") return now - 60 * MINUTE;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "now", "3m", "2h", "1d". */
export function agoShort(ms: number): string {
  const m = Math.floor(Math.max(0, ms) / MINUTE);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

/** "just now", "3 min ago", "2 h ago". */
export function agoLong(ms: number): string {
  const m = Math.floor(Math.max(0, ms) / MINUTE);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

/** "Fixer", "Fixer and Triage", "Fixer, Triage and Reviewer". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export interface PersonActivity {
  actor: ActivityActor;
  /** The task they are on now, or null. */
  current: string | null;
  /** Latest event of theirs on the current task inside the window. */
  currentAt: number | null;
  /** Agents helping them on the current task. */
  helpers: ActivityActor[];
  /** Their latest event in the window. */
  lastAt: number | null;
  /** Tasks they touched in the window other than the current one, latest first. */
  earlier: string[];
}

export interface TaskActivity {
  object: ActivityObject;
  /** People on it now, in your people order. */
  people: ActivityActor[];
  /** Agents helping the people on it. */
  helpers: ActivityActor[];
  /** Agents working on it with nobody on it now. */
  alone: ActivityActor[];
  /** Everyone else who touched it in the window, latest first. */
  earlier: ActivityActor[];
  lastAt: number;
}

export interface ActivityGroup {
  key: string;
  tasks: TaskActivity[];
}

export interface ActivitySnapshot {
  people: PersonActivity[];
  groups: ActivityGroup[];
  /** Task id → task, for every task touched in the window. */
  tasks: Map<string, TaskActivity>;
  withAI: number;
  agents: number;
  taskCount: number;
}

export interface DeriveOptions {
  actors: ActivityActor[];
  objects: ActivityObject[];
  events: ActivityEvent[];
  now: number;
  range: ActivityRange;
  currentWindow?: number;
  currentOf?: (actorId: string, events: ActivityEvent[]) => string | null | undefined;
  pairsOf?: (personId: string, events: ActivityEvent[]) => string[] | undefined;
  groupBy?: ActivityGroupBy;
}

export function groupKey(object: ActivityObject, groupBy: ActivityGroupBy): string {
  if (typeof groupBy === "function") return groupBy(object);
  return (groupBy === "kind" ? object.kind : object.group) || "Other";
}

/**
 * One pass over the window: each person on their current task (latest event in the last currentWindow, or
 * currentOf), the agents that touched that task in the same stretch (or pairsOf), and every touched task grouped,
 * current ones first (in people order), then agents on their own, then the ones only touched earlier.
 */
export function deriveActivity({ actors, objects, events, now, range, currentWindow = DEFAULT_CURRENT_WINDOW, currentOf, pairsOf, groupBy = "group" }: DeriveOptions): ActivitySnapshot {
  const start = rangeStart(range, now);
  const recentFrom = now - currentWindow;
  const inWindow = events.filter((e) => e.at > start && e.at <= now).sort((a, b) => b.at - a.at);
  const actorById = new Map(actors.map((a) => [a.id, a]));
  const objectById = new Map(objects.map((o) => [o.id, o]));
  const objectOrder = new Map(objects.map((o, i) => [o.id, i]));

  const people: PersonActivity[] = [];
  const currentPeople = new Map<string, ActivityActor[]>();
  const helpersOn = new Map<string, ActivityActor[]>();
  for (const actor of actors) {
    if (actor.kind !== "person") continue;
    const own = inWindow.filter((e) => e.actorId === actor.id);
    const derivedCurrent = own.find((e) => e.at > recentFrom && objectById.has(e.objectId))?.objectId ?? null;
    const custom = currentOf?.(actor.id, inWindow);
    const current = custom === undefined ? derivedCurrent : custom && objectById.has(custom) ? custom : null;
    let helpers: ActivityActor[] = [];
    if (current) {
      const pairs = pairsOf?.(actor.id, inWindow);
      const ids = pairs ?? [...new Set(inWindow.filter((e) => e.objectId === current && e.at > recentFrom && actorById.get(e.actorId)?.kind === "agent").map((e) => e.actorId))];
      helpers = ids.flatMap((id) => {
        const a = actorById.get(id);
        return a && a.kind === "agent" ? [a] : [];
      });
      currentPeople.set(current, [...(currentPeople.get(current) ?? []), actor]);
      const list = helpersOn.get(current) ?? [];
      for (const h of helpers) if (!list.includes(h)) list.push(h);
      helpersOn.set(current, list);
    }
    const earlier = [...new Set(own.map((e) => e.objectId))].filter((id) => id !== current && objectById.has(id));
    people.push({
      actor,
      current,
      currentAt: current ? (own.find((e) => e.objectId === current)?.at ?? null) : null,
      helpers,
      lastAt: own[0]?.at ?? null,
      earlier,
    });
  }

  const touched = new Set<string>();
  for (const e of inWindow) if (objectById.has(e.objectId)) touched.add(e.objectId);
  for (const id of currentPeople.keys()) touched.add(id);

  const tasks = new Map<string, TaskActivity>();
  for (const id of touched) {
    const object = objectById.get(id)!;
    const on = currentPeople.get(id) ?? [];
    const helpers = helpersOn.get(id) ?? [];
    const evs = inWindow.filter((e) => e.objectId === id);
    const alone = on.length
      ? []
      : [...new Set(evs.filter((e) => e.at > recentFrom && actorById.get(e.actorId)?.kind === "agent").map((e) => e.actorId))].map((a) => actorById.get(a)!);
    const shown = new Set([...on, ...helpers, ...alone].map((a) => a.id));
    const earlier = [...new Set(evs.map((e) => e.actorId))].filter((a) => !shown.has(a) && actorById.has(a)).map((a) => actorById.get(a)!);
    tasks.set(id, { object, people: on, helpers, alone, earlier, lastAt: evs[0]?.at ?? now });
  }

  const personIndex = new Map(people.map((p, i) => [p.actor.id, i]));
  const rank = (t: TaskActivity) => (t.people.length ? 0 : t.alone.length ? 1 : 2);
  const sorted = [...tasks.values()].sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r) return r;
    if (rank(a) === 0) return (personIndex.get(a.people[0]!.id) ?? 0) - (personIndex.get(b.people[0]!.id) ?? 0);
    return (objectOrder.get(a.object.id) ?? 0) - (objectOrder.get(b.object.id) ?? 0);
  });
  // Groups keep the order of your objects, so a group does not move when its first task changes rank.
  const groupOrder = new Map<string, number>();
  for (const o of objects) {
    const k = groupKey(o, groupBy);
    if (!groupOrder.has(k)) groupOrder.set(k, groupOrder.size);
  }
  const byGroup = new Map<string, TaskActivity[]>();
  for (const t of sorted) {
    const k = groupKey(t.object, groupBy);
    byGroup.set(k, [...(byGroup.get(k) ?? []), t]);
  }
  const groups = [...byGroup.entries()].sort((a, b) => (groupOrder.get(a[0]) ?? 0) - (groupOrder.get(b[0]) ?? 0)).map(([key, list]) => ({ key, tasks: list }));

  const agents = new Set(inWindow.filter((e) => actorById.get(e.actorId)?.kind === "agent").map((e) => e.actorId)).size;
  return { people, groups, tasks, withAI: people.filter((p) => p.helpers.length).length, agents, taskCount: tasks.size };
}

/** The sentence a person row reads out: "On Checkout button fails on retry, with Fixer, 3 min ago. 2 more earlier." */
export function personSummary(p: PersonActivity, objects: Map<string, ActivityObject>, now: number): string {
  const more = p.earlier.length ? ` ${p.earlier.length} more earlier.` : "";
  if (p.current) {
    const label = objects.get(p.current)?.label ?? p.current;
    const who = p.helpers.length ? `with ${joinNames(p.helpers.map((h) => h.name))}` : "solo";
    const when = p.currentAt != null ? `, ${agoLong(now - p.currentAt)}` : "";
    return `On ${label}, ${who}${when}.${more}`;
  }
  if (p.lastAt != null) return `Not on a task now, last active ${agoLong(now - p.lastAt)}.${more}`;
  return "No activity in this window.";
}

/** What a task row reads out about who is on it: "Maya Okafor with Fixer", "Triage on its own", "Jun Park earlier". */
export function taskWho(t: TaskActivity): string {
  if (t.people.length) return `${joinNames(t.people.map((p) => p.name))} ${t.helpers.length ? `with ${joinNames(t.helpers.map((h) => h.name))}` : "solo"}`;
  if (t.alone.length) return `${joinNames(t.alone.map((a) => a.name))} on ${t.alone.length > 1 ? "their" : "its"} own`;
  if (t.earlier.length) return `${t.earlier.map((a) => a.name).join(", ")} earlier`;
  return "";
}
