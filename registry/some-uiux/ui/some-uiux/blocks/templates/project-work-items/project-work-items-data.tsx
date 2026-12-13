/**
 * Demo data for the Project Work Items template: a made-up launch in January and February 2027. Replace it with
 * yours; the template only reads these shapes. Dates are ISO days ("2027-01-04"), both ends inclusive.
 */

export interface Person {
  id: string;
  name: string;
  /** Photo or illustration URL. */
  avatar: string;
}

export interface Agent {
  id: string;
  name: string;
  /** What it does on this project, shown after the name: "Atlas · Planner". */
  role: string;
  /** Model or product name; picks the monogram glyph. */
  model: string;
  /** What it is doing now, in the sidebar. */
  activity: string;
  /** "running" draws the line in the running colour with a dot. */
  state?: "running" | "idle";
}

/** Who owns an item: a person, an agent (optionally in another role), or nobody. */
export type Owner = { person: string } | { agent: string; role?: string };

export type ItemStatus = "done" | "progress" | "running" | "planned";
export type Priority = "Low" | "Medium" | "High" | "Urgent";

export interface Subtask {
  id: string;
  label: string;
  done: boolean;
}

export interface WorkItem {
  /** "LRK-083". */
  id: string;
  title: string;
  /** A shorter name for sentences ("QA still starts Feb 17"). */
  short?: string;
  emoji: string;
  /** GROUPS id. */
  group: string;
  start: string;
  end: string;
  status: ItemStatus;
  owner?: Owner;
  /** 0 to 100, for items in progress or running. */
  progress?: number;
  priority?: Priority;
  subtasks?: Subtask[];
  /** Ids of the items this one waits on. */
  after?: string[];
  /** A one-day marker (the launch), drawn as a diamond. */
  milestone?: boolean;
}

export interface Group {
  id: string;
  title: string;
  emoji: string;
}

export const PROJECT = {
  name: "Larkfield 2.0 launch",
  short: "2.0 launch",
  workspace: "Larkfield",
  /** The project's own dates, for the header. */
  start: "2027-01-04",
  end: "2027-02-26",
};

/** The span the timeline, the list tracks and the calendar cover. */
export const RANGE = { start: "2027-01-04", end: "2027-02-28" };

/** "Today" for the demo, fixed so the server and the client agree. */
export const TODAY = "2027-01-21";

export const PEOPLE: Person[] = [
  { id: "mara", name: "Mara Lind", avatar: "/demo/analytics/avatar-mara-lind.svg" },
  { id: "theo", name: "Theo Park", avatar: "/demo/analytics/avatar-theo-park.svg" },
  { id: "ines", name: "Ines Duarte", avatar: "/demo/analytics/avatar-ines-duarte.svg" },
  { id: "sam", name: "Sam Okafor", avatar: "/demo/analytics/avatar-sam-okafor.svg" },
];

export const AGENTS: Agent[] = [
  { id: "atlas", name: "Atlas", role: "Planner", model: "Atlas", activity: "Watching dates" },
  { id: "nova", name: "Nova", role: "Ops", model: "Nova", activity: "Running the usage pull", state: "running" },
  { id: "lumen", name: "Lumen", role: "Research", model: "Lumen", activity: "Done, Jan 12" },
];

export const GROUPS: Group[] = [
  { id: "discovery", title: "Discovery and design", emoji: "🧭" },
  { id: "build", title: "Build and launch", emoji: "🛠️" },
];

export const ITEMS: WorkItem[] = [
  { id: "LRK-081", title: "Customer interviews", emoji: "🔍", group: "discovery", start: "2027-01-04", end: "2027-01-13", status: "done", owner: { person: "mara" }, priority: "High" },
  { id: "LRK-082", title: "Pricing research", emoji: "🔍", group: "discovery", start: "2027-01-06", end: "2027-01-12", status: "done", owner: { agent: "lumen" }, priority: "Medium" },
  { id: "LRK-083", title: "Information architecture", emoji: "✏️", group: "discovery", start: "2027-01-12", end: "2027-01-19", status: "progress", progress: 80, owner: { person: "ines" }, priority: "High" },
  {
    id: "LRK-084",
    title: "Wireframes",
    emoji: "✏️",
    group: "discovery",
    start: "2027-01-18",
    end: "2027-01-29",
    status: "progress",
    progress: 35,
    owner: { person: "mara" },
    priority: "High",
    subtasks: [
      { id: "s1", label: "Onboarding screens", done: true },
      { id: "s2", label: "Settings screens", done: true },
      { id: "s3", label: "Empty and error states", done: false },
      { id: "s4", label: "Mobile breakpoints", done: false },
      { id: "s5", label: "Billing screens", done: false },
    ],
  },
  { id: "LRK-085", title: "Usage data pull", emoji: "📊", group: "discovery", start: "2027-01-19", end: "2027-01-23", status: "running", progress: 62, owner: { agent: "nova" }, priority: "Medium" },
  { id: "LRK-086", title: "Design review", emoji: "👀", group: "discovery", start: "2027-02-01", end: "2027-02-02", status: "planned", priority: "Medium", after: ["LRK-084"] },
  { id: "LRK-087", title: "API contract", emoji: "📦", group: "build", start: "2027-01-22", end: "2027-01-29", status: "planned", owner: { person: "sam" }, priority: "High", after: ["LRK-083"] },
  { id: "LRK-088", title: "Onboarding flow", emoji: "✏️", group: "build", start: "2027-02-03", end: "2027-02-12", status: "planned", owner: { person: "mara" }, priority: "Medium", after: ["LRK-086"] },
  { id: "LRK-089", title: "Billing integration", emoji: "📦", group: "build", start: "2027-01-30", end: "2027-02-13", status: "planned", owner: { person: "theo" }, priority: "High", after: ["LRK-087"] },
  { id: "LRK-090", title: "Data migration", emoji: "📊", group: "build", start: "2027-02-08", end: "2027-02-14", status: "planned", owner: { agent: "nova" }, priority: "Medium" },
  { id: "LRK-091", title: "QA pass", short: "QA", emoji: "🧪", group: "build", start: "2027-02-17", end: "2027-02-23", status: "planned", owner: { person: "ines" }, priority: "High", after: ["LRK-089"] },
  { id: "LRK-092", title: "Release notes", emoji: "📝", group: "build", start: "2027-02-19", end: "2027-02-23", status: "planned", owner: { agent: "atlas", role: "Writer" }, priority: "Low" },
  { id: "LRK-093", title: "Launch", emoji: "🚀", group: "build", start: "2027-02-25", end: "2027-02-25", status: "planned", milestone: true, priority: "Urgent", after: ["LRK-091"] },
];

/**
 * The Planner's proposal: LRK-083 runs late, so it gets `extend` more days and whatever waits on it moves with
 * knockOn (see the template). Nothing moves until a person approves.
 */
export const PLAN = {
  id: "plan-lrk-083",
  agent: "atlas",
  item: "LRK-083",
  extend: 3,
};
