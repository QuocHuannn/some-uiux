/**
 * Demo data for the Projects App template: Bookwell, a made-up company that builds software for libraries, on
 * Wednesday, December 2, 2026. Every screen derives from TASKS and ISSUES; replace them with yours (the `tasks` and
 * `issues` props). Dates are ISO days ("2026-12-02"), both ends inclusive.
 */

export type Stage = "todo" | "in-progress" | "in-review" | "blocked" | "done";
export type Priority = "urgent" | "high" | "medium" | "low" | "none";
export type Health = "on-track" | "at-risk" | "off-track";

export interface Person {
  id: string;
  name: string;
  email: string;
  /** What they do here, under the name in Team. */
  title: string;
  /** Workspace role id (ROLES). */
  role: string;
}

export interface Agent {
  id: string;
  name: string;
  /** Model name; picks the monogram glyph. */
  model: string;
  /** One line: what the agent does in this workspace. */
  does: string;
  /** Projects it works on. */
  projects: string[];
}

export interface Milestone {
  id: string;
  project: string;
  title: string;
}

export interface Project {
  id: string;
  /** Prefix of its task ids: "LKR". */
  key: string;
  name: string;
  summary: string;
  start: string;
  end: string;
  health: Health;
  /** Person id. */
  lead: string;
  /** The number the project moves, for the project page. */
  goal: { label: string; value: number; target: number; note: string };
  /** A 16px path for the sidebar mark. */
  glyph: string;
  /** Member ids with their project role id. */
  members: Record<string, string>;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
  /** Person id. */
  assignee?: string;
}

/** One line in a task's history: "moved it to In review". */
export interface TaskEvent {
  id: string;
  /** Person or agent id. */
  who: string;
  text: string;
  /** Epoch ms. */
  at: number;
}

/** A comment in a task's thread. Agents cite tasks: `sources` are task ids, marked [1], [2] in the body. */
export interface TaskComment {
  id: string;
  /** Person or agent id. */
  author: string;
  body: string;
  /** Epoch ms. */
  at: number;
  /** As shown: "Dec 1, 16:20". */
  time: string;
  sources?: string[];
}

export interface Task {
  /** "LKR-42". */
  id: string;
  project: string;
  milestone: string;
  title: string;
  stage: Stage;
  /** Person or agent id. */
  owner?: string;
  priority: Priority;
  labels: string[];
  start: string;
  due: string;
  /** Markdown: [text](url) links and [[LKR-45]] task chips. */
  description?: string;
  subtasks?: Subtask[];
  /** Ids of the tasks this one waits on. */
  after?: string[];
  /** Order on the board and in the lists; lower first. */
  rank: number;
  thread?: TaskComment[];
  events?: TaskEvent[];
}

/** What the triage agent proposes for a new issue. */
export interface Proposal {
  project: string;
  milestone: string;
  owner?: string;
  priority: Priority;
  labels: string[];
}

export interface NewIssue {
  id: string;
  title: string;
  body: string;
  /** Where it came from: "Riverside desk". */
  from: string;
  /** Epoch ms. */
  at: number;
  proposal: Proposal;
  /** Why the agent proposes it. */
  why: string;
  /** Tasks it read. */
  read: string[];
  unread?: boolean;
}

export const COMPANY = { name: "Bookwell", tagline: "Library software" };

/** "Now" for the demo, fixed so the server and the client agree: Wed, Dec 2, 2026, 9:42 (UTC). */
export const TODAY = "2026-12-02";
export const NOW = Date.UTC(2026, 11, 2, 9, 42);
const M = 60_000;
const H = 60 * M;
const D = 24 * H;

export const STAGES: { id: Stage; title: string }[] = [
  { id: "todo", title: "To do" },
  { id: "in-progress", title: "In progress" },
  { id: "in-review", title: "In review" },
  { id: "blocked", title: "Blocked" },
  { id: "done", title: "Done" },
];

export const PRIORITIES: { id: Priority; title: string }[] = [
  { id: "urgent", title: "Urgent" },
  { id: "high", title: "High" },
  { id: "medium", title: "Medium" },
  { id: "low", title: "Low" },
  { id: "none", title: "No priority" },
];

export const LABELS = ["app", "design", "backend", "hardware", "staff", "a11y", "words", "notifications"];

/** Workspace and project roles. */
export const ROLES = [
  { id: "admin", name: "Admin", builtIn: true, description: "Everything, including members and billing" },
  { id: "editor", name: "Editor", builtIn: true, description: "Create, edit and move tasks" },
  { id: "viewer", name: "Viewer", builtIn: true, description: "Read and comment" },
  { id: "guest", name: "Guest", builtIn: true, description: "Only the projects they are added to" },
];

export const PEOPLE: Person[] = [
  { id: "ana", name: "Ana Costa", email: "ana@bookwell.example", title: "Product lead", role: "admin" },
  { id: "tomas", name: "Tomas Ortega", email: "tomas@bookwell.example", title: "App engineer", role: "editor" },
  { id: "mara", name: "Mara Lindqvist", email: "mara@bookwell.example", title: "Designer", role: "editor" },
  { id: "priya", name: "Priya Raman", email: "priya@bookwell.example", title: "Backend engineer", role: "editor" },
  { id: "leo", name: "Leo Duarte", email: "leo@bookwell.example", title: "Accessibility and QA", role: "editor" },
  { id: "jonas", name: "Jonas Berg", email: "jonas@bookwell.example", title: "Branch operations", role: "editor" },
  { id: "linh", name: "Linh Tran", email: "linh@elmstreet.example", title: "Librarian, Elm Street branch", role: "guest" },
];

/** The viewer: "you" in the app. */
export const ME = "ana";

export const AGENTS: Agent[] = [
  { id: "planner", name: "Planner", model: "Atlas 5", does: "Watches dates and dependencies and proposes moves", projects: ["lockers", "renewal", "events", "kiosks"] },
  { id: "scribe", name: "Scribe", model: "Atlas 5", does: "Writes the morning standup from the tasks", projects: ["lockers", "renewal"] },
  { id: "sorter", name: "Sorter", model: "Atlas Mini 5", does: "Triages new issues: project, milestone, owner, priority and labels", projects: ["lockers", "renewal", "events", "kiosks"] },
];

const LOCKER = "M3 2.75h10v10.5H3zM8 2.75v10.5M5.5 7.5v1M10.5 7.5v1";
const CARD = "M2.5 4h11v8h-11zM2.5 6.5h11M4.5 10h3";
const CAL = "M2.75 4h10.5v9.25H2.75zM2.75 7h10.5M5.5 2.5v2.5M10.5 2.5v2.5";
const KIOSK = "M4.5 2.75h7v7h-7zM6 13.25h4M8 9.75v3.5M6.5 5.5h3";

export const PROJECTS: Project[] = [
  {
    id: "lockers",
    key: "LKR",
    name: "Locker pickup",
    summary: "Patrons put a hold on a book in the app and collect it from a 24-hour locker at a branch, so a hold no longer waits for opening hours.",
    start: "2026-10-05",
    end: "2026-12-18",
    health: "at-risk",
    lead: "ana",
    goal: { label: "Holds from lockers", value: 31, target: 50, note: "Goal 50%, staff beta" },
    glyph: LOCKER,
    members: { ana: "admin", tomas: "editor", mara: "editor", priya: "editor", leo: "editor", jonas: "editor", linh: "viewer" },
  },
  {
    id: "renewal",
    key: "CRD",
    name: "Card renewal online",
    summary: "A library card renews from the app with a photo check, so nobody queues at the desk once a year.",
    start: "2026-11-02",
    end: "2027-01-15",
    health: "on-track",
    lead: "mara",
    goal: { label: "Renewals in the app", value: 0, target: 60, note: "Goal 60% of renewals" },
    glyph: CARD,
    members: { ana: "editor", mara: "admin", tomas: "editor", priya: "editor" },
  },
  {
    id: "events",
    key: "EVT",
    name: "Events calendar",
    summary: "One calendar for every branch's storytimes, classes and clubs, with sign-up and a waitlist.",
    start: "2026-11-09",
    end: "2026-12-22",
    health: "on-track",
    lead: "tomas",
    goal: { label: "Sign-ups in the app", value: 12, target: 40, note: "Goal 40% of sign-ups" },
    glyph: CAL,
    members: { tomas: "admin", mara: "editor", priya: "editor", leo: "editor" },
  },
  {
    id: "kiosks",
    key: "KSK",
    name: "Self-checkout kiosks",
    summary: "New self-checkout kiosks at three branches: DVDs in security cases, a card barcode sign-in and a staff override.",
    start: "2026-10-19",
    end: "2026-12-11",
    health: "off-track",
    lead: "jonas",
    goal: { label: "Checkouts at kiosks", value: 18, target: 45, note: "Goal 45% at three branches" },
    glyph: KIOSK,
    members: { jonas: "admin", priya: "editor", tomas: "editor", ana: "viewer" },
  },
];

export const MILESTONES: Milestone[] = [
  { id: "lkr-vendor", project: "lockers", title: "Vendor and sites" },
  { id: "lkr-bridge", project: "lockers", title: "Locker bridge" },
  { id: "lkr-pickup", project: "lockers", title: "Patron pickup flow" },
  { id: "lkr-pilot", project: "lockers", title: "Pilot at two branches" },
  { id: "lkr-launch", project: "lockers", title: "Network launch" },
  { id: "crd-photo", project: "renewal", title: "ID photo check" },
  { id: "crd-fee", project: "renewal", title: "Renewal fee" },
  { id: "evt-one", project: "events", title: "One calendar" },
  { id: "evt-signup", project: "events", title: "Sign-up and waitlist" },
  { id: "ksk-scan", project: "kiosks", title: "Scanner and printer" },
  { id: "ksk-rollout", project: "kiosks", title: "Read-ahead and rollout" },
];

const ev = (id: string, who: string, text: string, ago: number): TaskEvent => ({ id, who, text, at: NOW - ago });

let rank = 0;
const t = (task: Omit<Task, "rank">): Task => ({ ...task, rank: ++rank });

export const TASKS: Task[] = [
  /* ── Locker pickup: Vendor and sites ── */
  t({ id: "LKR-11", project: "lockers", milestone: "lkr-vendor", title: "Pick the locker vendor", stage: "done", owner: "ana", priority: "high", labels: ["hardware"], start: "2026-10-05", due: "2026-10-09" }),
  t({ id: "LKR-12", project: "lockers", milestone: "lkr-vendor", title: "Site survey at Elm Street and Riverside", stage: "done", owner: "jonas", priority: "medium", labels: ["hardware"], start: "2026-10-08", due: "2026-10-14" }),
  t({ id: "LKR-13", project: "lockers", milestone: "lkr-vendor", title: "Power and network at both sites", stage: "done", owner: "jonas", priority: "medium", labels: ["hardware"], start: "2026-10-15", due: "2026-10-21", after: ["LKR-12"] }),
  t({ id: "LKR-14", project: "lockers", milestone: "lkr-vendor", title: "Door event format with the vendor", stage: "done", owner: "priya", priority: "high", labels: ["backend"], start: "2026-10-12", due: "2026-10-23" }),
  /* ── Locker bridge ── */
  t({ id: "LKR-16", project: "lockers", milestone: "lkr-bridge", title: "Locker bridge service for door events", stage: "done", owner: "priya", priority: "high", labels: ["backend"], start: "2026-10-26", due: "2026-11-06", after: ["LKR-14"] }),
  t({ id: "LKR-17", project: "lockers", milestone: "lkr-bridge", title: "Hold log writes a locker number", stage: "done", owner: "priya", priority: "medium", labels: ["backend"], start: "2026-11-02", due: "2026-11-06" }),
  t({ id: "LKR-18", project: "lockers", milestone: "lkr-bridge", title: "Staff screen to load a locker", stage: "done", owner: "mara", priority: "medium", labels: ["design", "staff"], start: "2026-10-26", due: "2026-11-04" }),
  t({ id: "LKR-19", project: "lockers", milestone: "lkr-bridge", title: "Load a locker from the desk scanner", stage: "done", owner: "tomas", priority: "medium", labels: ["staff"], start: "2026-11-05", due: "2026-11-11", after: ["LKR-18"] }),
  t({ id: "LKR-20", project: "lockers", milestone: "lkr-bridge", title: "Alerts for a stuck door", stage: "done", owner: "priya", priority: "low", labels: ["backend"], start: "2026-11-09", due: "2026-11-13", after: ["LKR-16"] }),
  /* ── Patron pickup flow ── */
  t({ id: "LKR-38", project: "lockers", milestone: "lkr-pickup", title: "Show free lockers per branch in the hold sheet", stage: "done", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-11-16", due: "2026-11-20" }),
  t({ id: "LKR-39", project: "lockers", milestone: "lkr-pickup", title: "Events for the pickup window", stage: "done", owner: "priya", priority: "medium", labels: ["backend"], start: "2026-11-16", due: "2026-11-19" }),
  t({ id: "LKR-40", project: "lockers", milestone: "lkr-pickup", title: "Branch picker with opening hours", stage: "done", owner: "mara", priority: "low", labels: ["design"], start: "2026-11-17", due: "2026-11-21" }),
  t({
    id: "LKR-41",
    project: "lockers",
    milestone: "lkr-pickup",
    title: "Choose a locker when placing a hold",
    stage: "in-progress",
    owner: "tomas",
    priority: "high",
    labels: ["app"],
    start: "2026-11-23",
    due: "2026-12-03",
    description: "In the hold sheet, a patron picks Locker at a branch with free lockers. The [[LKR-38]] counts decide which branches show. Holds that are too big for a locker fall back to the desk.",
    subtasks: [
      { id: "s1", title: "Locker option in the hold sheet", done: true, assignee: "tomas" },
      { id: "s2", title: "Too big for a locker", done: true, assignee: "tomas" },
      { id: "s3", title: "Change the branch after placing", done: false, assignee: "tomas" },
    ],
    events: [ev("e1", "tomas", "moved it to In progress", 6 * D)],
  }),
  t({
    id: "LKR-42",
    project: "lockers",
    milestone: "lkr-pickup",
    title: "Pickup code screen with a QR and a six-digit fallback",
    stage: "in-review",
    owner: "mara",
    priority: "high",
    labels: ["design", "app"],
    start: "2026-11-23",
    due: "2026-12-02",
    description:
      "When a hold lands in a locker the patron gets a code. Show it as a QR the locker scanner reads, with the six digits under it for the keypad when the scanner is dirty or the screen is cracked.\n\nThe screen stays bright while it is open and works with the phone turned sideways. Design: [Pickup flow designs](#/t/LKR-42). It must pass the screen reader check in [[LKR-45]] before the pilot.",
    subtasks: [
      { id: "s1", title: "QR at 240 px, readable at arm length", done: true, assignee: "mara" },
      { id: "s2", title: "Six digits in groups of three", done: true, assignee: "mara" },
      { id: "s3", title: "Keep the screen awake while the code is open", done: true, assignee: "tomas" },
      { id: "s4", title: "Landscape layout", done: false, assignee: "mara" },
      { id: "s5", title: "Brightness back to normal on close", done: false, assignee: "tomas" },
    ],
    thread: [
      { id: "c1", author: "leo", body: "I can start the screen reader pass as soon as this lands. Does the code read out as six digits or as two groups of three?", at: NOW - 17 * H, time: "Dec 1, 16:42" },
      { id: "c2", author: "mara", body: "Two groups of three, with a pause. Review is open, landscape is the last piece.", at: NOW - 16 * H, time: "Dec 1, 17:20" },
    ],
    events: [ev("e1", "mara", "moved it to In review", 18 * H), ev("e2", "ana", "set the priority to High", 4 * D)],
  }),
  t({
    id: "LKR-43",
    project: "lockers",
    milestone: "lkr-pickup",
    title: "Push and text message when a hold reaches its locker",
    stage: "in-progress",
    owner: "priya",
    priority: "high",
    labels: ["backend", "notifications"],
    start: "2026-11-25",
    due: "2026-12-04",
    description: "Send a push, or a text for patrons without the app, when the door event for a loaded locker arrives from the [[LKR-16]] bridge.",
    subtasks: [
      { id: "s1", title: "Push with the branch and the locker number", done: true, assignee: "priya" },
      { id: "s2", title: "Text message fallback", done: false, assignee: "priya" },
    ],
  }),
  t({ id: "LKR-44", project: "lockers", milestone: "lkr-pickup", title: "Extend the pickup window once from the app", stage: "todo", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-12-01", due: "2026-12-04" }),
  t({
    id: "LKR-45",
    project: "lockers",
    milestone: "lkr-pickup",
    title: "Screen reader pass on the pickup flow",
    stage: "blocked",
    owner: "leo",
    priority: "high",
    labels: ["a11y"],
    start: "2026-12-01",
    due: "2026-12-04",
    after: ["LKR-42"],
    description: "Go through the hold sheet, the pickup code and the expired pickup with the screen readers of both phones. Blocked until [[LKR-42]] is merged.",
  }),
  t({ id: "LKR-46", project: "lockers", milestone: "lkr-pickup", title: "Words for an expired pickup and the return to the shelf", stage: "todo", owner: "ana", priority: "medium", labels: ["words"], start: "2026-11-27", due: "2026-12-01" }),
  t({ id: "LKR-47", project: "lockers", milestone: "lkr-pickup", title: "Pickup code without signal", stage: "todo", owner: "tomas", priority: "high", labels: ["app"], start: "2026-12-02", due: "2026-12-04", after: ["LKR-42"] }),
  /* ── Pilot at two branches ── */
  t({ id: "LKR-49", project: "lockers", milestone: "lkr-pilot", title: "Pilot dashboard for pickups and no-shows", stage: "in-progress", owner: "priya", priority: "medium", labels: ["backend", "staff"], start: "2026-11-30", due: "2026-12-09" }),
  t({ id: "LKR-50", project: "lockers", milestone: "lkr-pilot", title: "Pilot build of the app for test phones", stage: "in-progress", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-12-03", due: "2026-12-08" }),
  t({ id: "LKR-51", project: "lockers", milestone: "lkr-pilot", title: "Install the lockers at Elm Street", stage: "todo", owner: "jonas", priority: "high", labels: ["hardware"], start: "2026-12-07", due: "2026-12-08", after: ["LKR-13"] }),
  t({ id: "LKR-52", project: "lockers", milestone: "lkr-pilot", title: "Pilot signs at both branches", stage: "todo", owner: "mara", priority: "low", labels: ["design"], start: "2026-12-07", due: "2026-12-08" }),
  t({ id: "LKR-53", project: "lockers", milestone: "lkr-pilot", title: "Train the desk staff at both branches", stage: "todo", owner: "linh", priority: "medium", labels: ["staff"], start: "2026-12-09", due: "2026-12-10", after: ["LKR-51"] }),
  t({ id: "LKR-54", project: "lockers", milestone: "lkr-pilot", title: "On-call rota for jammed doors", stage: "todo", owner: "jonas", priority: "low", labels: ["staff"], start: "2026-12-09", due: "2026-12-09", after: ["LKR-51"] }),
  t({ id: "LKR-55", project: "lockers", milestone: "lkr-pilot", title: "Turn on lockers for 200 pilot patrons", stage: "todo", owner: "priya", priority: "high", labels: ["backend"], start: "2026-12-10", due: "2026-12-10", after: ["LKR-53", "LKR-54", "LKR-50"] }),
  t({ id: "LKR-56", project: "lockers", milestone: "lkr-pilot", title: "Ask pilot patrons about their first pickup", stage: "todo", owner: "scribe", priority: "low", labels: ["words"], start: "2026-12-11", due: "2026-12-11", after: ["LKR-55"] }),
  t({ id: "LKR-57", project: "lockers", milestone: "lkr-pilot", title: "Go or no-go for the network", stage: "todo", owner: "ana", priority: "urgent", labels: [], start: "2026-12-11", due: "2026-12-11", after: ["LKR-55"] }),
  /* ── Network launch ── */
  t({ id: "LKR-58", project: "lockers", milestone: "lkr-launch", title: "Rollout plan for the other twelve branches", stage: "todo", owner: "jonas", priority: "medium", labels: ["staff"], start: "2026-12-15", due: "2026-12-17", after: ["LKR-57"] }),
  t({ id: "LKR-59", project: "lockers", milestone: "lkr-launch", title: "Network launch day", stage: "todo", owner: "ana", priority: "high", labels: [], start: "2026-12-18", due: "2026-12-18", after: ["LKR-58"] }),

  /* ── Card renewal online ── */
  t({ id: "CRD-7", project: "renewal", milestone: "crd-photo", title: "Renewal reminder email 30 days out", stage: "done", owner: "priya", priority: "medium", labels: ["notifications"], start: "2026-11-02", due: "2026-11-10" }),
  t({ id: "CRD-8", project: "renewal", milestone: "crd-photo", title: "Renew from the account page", stage: "done", owner: "mara", priority: "high", labels: ["design", "app"], start: "2026-11-09", due: "2026-11-20" }),
  t({ id: "CRD-9", project: "renewal", milestone: "crd-photo", title: "Address change during renewal", stage: "in-progress", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-11-23", due: "2026-12-08" }),
  t({ id: "CRD-10", project: "renewal", milestone: "crd-photo", title: "ID photo upload with a face check", stage: "in-progress", owner: "priya", priority: "high", labels: ["backend"], start: "2026-11-25", due: "2026-12-11" }),
  t({ id: "CRD-11", project: "renewal", milestone: "crd-photo", title: "Staff queue for photos that fail the check", stage: "todo", owner: "mara", priority: "medium", labels: ["staff", "design"], start: "2026-12-07", due: "2026-12-10", after: ["CRD-10"] }),
  t({ id: "CRD-12", project: "renewal", milestone: "crd-fee", title: "Pay the renewal fee in the app", stage: "todo", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-12-14", due: "2027-01-08" }),
  t({ id: "CRD-13", project: "renewal", milestone: "crd-fee", title: "Receipt by email", stage: "todo", owner: "priya", priority: "low", labels: ["notifications"], start: "2027-01-04", due: "2027-01-12" }),

  /* ── Events calendar ── */
  t({ id: "EVT-3", project: "events", milestone: "evt-one", title: "Import events from the branch sheets", stage: "done", owner: "priya", priority: "high", labels: ["backend"], start: "2026-11-09", due: "2026-11-18" }),
  t({ id: "EVT-4", project: "events", milestone: "evt-one", title: "Calendar view by week", stage: "done", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-11-16", due: "2026-11-27" }),
  t({ id: "EVT-5", project: "events", milestone: "evt-one", title: "Filter by age group and branch", stage: "in-progress", owner: "tomas", priority: "medium", labels: ["app"], start: "2026-11-30", due: "2026-12-09" }),
  t({ id: "EVT-6", project: "events", milestone: "evt-one", title: "Add an event to my phone's calendar", stage: "in-review", owner: "mara", priority: "low", labels: ["app"], start: "2026-11-26", due: "2026-12-04" }),
  t({ id: "EVT-8", project: "events", milestone: "evt-one", title: "Accessible event descriptions", stage: "todo", owner: "leo", priority: "medium", labels: ["a11y", "words"], start: "2026-12-07", due: "2026-12-15" }),
  t({ id: "EVT-7", project: "events", milestone: "evt-signup", title: "Sign up for a storytime with a waitlist", stage: "todo", owner: "tomas", priority: "high", labels: ["app", "backend"], start: "2026-12-10", due: "2026-12-18", after: ["EVT-5"] }),

  /* ── Self-checkout kiosks ── */
  t({ id: "KSK-9", project: "kiosks", milestone: "ksk-scan", title: "Kiosk scanner driver update", stage: "done", owner: "jonas", priority: "high", labels: ["hardware"], start: "2026-10-19", due: "2026-10-30" }),
  t({ id: "KSK-11", project: "kiosks", milestone: "ksk-scan", title: "Receipt printer at three branches", stage: "done", owner: "jonas", priority: "medium", labels: ["hardware"], start: "2026-10-26", due: "2026-11-13" }),
  t({ id: "KSK-12", project: "kiosks", milestone: "ksk-rollout", title: "Self-checkout for DVDs in a security case", stage: "in-progress", owner: "priya", priority: "high", labels: ["hardware", "backend"], start: "2026-11-16", due: "2026-11-30" }),
  t({ id: "KSK-13", project: "kiosks", milestone: "ksk-rollout", title: "Kiosk sign-in with a library card barcode", stage: "todo", owner: "tomas", priority: "high", labels: ["app"], start: "2026-11-18", due: "2026-11-25" }),
  t({ id: "KSK-14", project: "kiosks", milestone: "ksk-rollout", title: "Staff override for a stuck item", stage: "blocked", owner: "jonas", priority: "medium", labels: ["staff"], start: "2026-12-03", due: "2026-12-09", after: ["KSK-12"] }),
  t({ id: "KSK-15", project: "kiosks", milestone: "ksk-rollout", title: "Rollout to the main branch", stage: "todo", owner: "jonas", priority: "high", labels: ["staff"], start: "2026-12-10", due: "2026-12-11", after: ["KSK-13", "KSK-14"] }),
];

export const ISSUES: NewIssue[] = [
  {
    id: "iss-1",
    title: "Locker 14 at Riverside opens, but the app still says the book is waiting",
    body: "A patron collected her book at 8:12 and the app showed \"Ready for pickup\" until noon. Happened twice this week, both on locker 14.",
    from: "Riverside desk",
    at: NOW - 48 * M,
    proposal: { project: "lockers", milestone: "lkr-pilot", owner: "jonas", priority: "high", labels: ["hardware", "backend"] },
    why: "The door event reached the hold log four hours late, the same path as the door event work. Locker 14 is on the bank Jonas updated, so he knows it best. It should be fixed before the pilot.",
    read: ["LKR-14", "LKR-16"],
    unread: true,
  },
  {
    id: "iss-2",
    title: "QR code too small on older phones",
    body: "On a small phone with large text turned on, the QR shrinks to fit the six digits and the locker scanner misses it.",
    from: "Elm Street beta form",
    at: NOW - 1 * H - 10 * M,
    proposal: { project: "lockers", milestone: "lkr-pickup", owner: "mara", priority: "medium", labels: ["design", "a11y"] },
    why: "It is the pickup code screen that Mara has in review, so it belongs with that work before it merges.",
    read: ["LKR-42"],
    unread: true,
  },
  {
    id: "iss-3",
    title: "Patrons want a reminder the day before the locker window ends",
    body: "Three patrons asked at the desk for a reminder: the window is three days and they lose track of it.",
    from: "Branch feedback",
    at: NOW - 3 * H,
    proposal: { project: "lockers", milestone: "lkr-launch", owner: "priya", priority: "medium", labels: ["notifications"] },
    why: "Priya owns the pickup messages, and it can wait for the network launch: the pilot runs with the window as it is.",
    read: ["LKR-43", "LKR-44"],
  },
  {
    id: "iss-4",
    title: "Calendar lists past events first on Android",
    body: "The week view on Android starts with Monday's events even on a Friday, so today's storytime is off screen.",
    from: "Events beta form",
    at: NOW - 3 * H - 30 * M,
    proposal: { project: "events", milestone: "evt-one", owner: "tomas", priority: "low", labels: ["app"] },
    why: "Tomas built the week view, and the filter work he has in progress touches the same list.",
    read: ["EVT-4", "EVT-5"],
  },
];

/**
 * The Planner's date move: the vendor delivers the Elm Street lockers a day after the install was meant to end, so the
 * install moves to the day after delivery and everything that waits on it moves with it. Nothing moves until a person
 * approves.
 */
export const PLAN = {
  id: "plan-pilot",
  agent: "planner",
  project: "lockers",
  milestone: "lkr-pilot",
  root: "LKR-51",
  /** The new span of the root task. */
  start: "2026-12-10",
  end: "2026-12-10",
  /** The delivery day the vendor gave. */
  delivery: "2026-12-09",
  requestedAt: NOW - 12 * M,
};
