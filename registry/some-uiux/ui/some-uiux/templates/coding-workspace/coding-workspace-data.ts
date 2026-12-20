/**
 * The made-up team behind the Coding Workspace: Marlow, a household budgeting app built across four repositories
 * by three people and three coding agents. Tasks, specs, the knowledge map and the activity history all live here
 * as plain arrays and pure helpers (no React), so every screen derives from one task list. Replace it with yours.
 *
 * Times are minutes before the demo's fixed "now", so the server and the browser print the same thing.
 */

export type RepoId = "api" | "web" | "mobile" | "infra";
export type TaskStatus = "queued" | "running" | "review" | "merged";
export type Priority = "urgent" | "high" | "normal" | "low";

export interface Repo {
  id: RepoId;
  name: string;
  /** What lives there, one line. */
  about: string;
  color: string;
  /** How the latest CI run on main went. */
  ci: "passing" | "failing" | "running";
  /** Share of lines covered by tests, 0..100. */
  coverage: number;
  /** Chance in 100 that a CI run on main passes (shapes the run history). */
  ciGreen: number;
  /** Typical CI run length in minutes. */
  ciMinutes: number;
  /** Number of the task merged most recently; the cycle history counts back from it. */
  lastMerged: number;
}

export interface Actor {
  id: string;
  name: string;
  kind: "person" | "agent";
  /** Agents: the model they run on. */
  model?: string;
}

export interface Criterion {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  repo: RepoId;
  title: string;
  status: TaskStatus;
  priority: Priority;
  assignee?: string;
  criteria: Criterion[];
  spec?: string;
  /** Minutes ago it last changed. */
  updated: number;
  /** Running agent tasks: minutes since the agent picked it up. */
  started?: number;
  /** Running agent tasks: dollars spent so far. */
  cost?: number;
  /** A running agent is waiting on a person: what it asks to do. */
  waiting?: string;
}

export interface SpecSection {
  title: string;
  body?: string;
  bullets?: string[];
}

export interface Spec {
  id: string;
  title: string;
  repo: RepoId;
  owner: string;
  status: "draft" | "approved";
  /** Minutes ago it was edited. */
  edited: number;
  summary: string;
  sections: SpecSection[];
  /** The task whose criteria this spec's acceptance list is. */
  task: string;
  /** Criteria that fail when the agent checks them (the demo keeps one honest failure): what the test printed and why, in a few words. */
  failing?: { id: string; output: string; reason: string }[];
  /** The command the agent runs to check each criterion. */
  check: string;
}

export type NodeKind = "spec" | "task" | "decision" | "module";

export interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  /** Position in the 1000 × 560 map. */
  x: number;
  y: number;
  summary: string;
  /** For spec and task nodes: the record it stands for. */
  ref?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  /** How they relate, read from `from` to `to`. */
  rel: "implements" | "touches" | "constrains" | "depends on";
}

export const WORKSPACE = { name: "Marlow", tagline: "Household budgeting app" };

export const REPOS: Repo[] = [
  { id: "api", name: "marlow-api", about: "Ledger, budgets and bank sync", color: "var(--chart-1, oklch(0.585 0.2 277))", ci: "passing", coverage: 81, ciGreen: 94, ciMinutes: 7, lastMerged: 207 },
  { id: "web", name: "marlow-web", about: "The web app", color: "var(--chart-3, oklch(0.66 0.14 160))", ci: "running", coverage: 64, ciGreen: 88, ciMinutes: 11, lastMerged: 330 },
  { id: "mobile", name: "marlow-mobile", about: "iOS and Android", color: "var(--chart-4, oklch(0.74 0.15 75))", ci: "failing", coverage: 58, ciGreen: 71, ciMinutes: 18, lastMerged: 115 },
  { id: "infra", name: "marlow-infra", about: "Deploys, backups, keys", color: "var(--chart-5, oklch(0.62 0.19 20))", ci: "passing", coverage: 46, ciGreen: 97, ciMinutes: 4, lastMerged: 58 },
];
export const REPO_BY_ID = Object.fromEntries(REPOS.map((r) => [r.id, r])) as Record<RepoId, Repo>;

export const ACTORS: Actor[] = [
  { id: "priya", name: "Priya Raman", kind: "person" },
  { id: "tomas", name: "Tomás Okafor", kind: "person" },
  { id: "lin", name: "Lin Zhou", kind: "person" },
  { id: "atlas", name: "Atlas", kind: "agent", model: "Atlas 2" },
  { id: "nova", name: "Nova", kind: "agent", model: "Nova 5" },
  { id: "sable", name: "Sable", kind: "agent", model: "Sable 1.5" },
];
export const ACTOR_BY_ID = Object.fromEntries(ACTORS.map((a) => [a.id, a])) as Record<string, Actor>;
export const AGENTS = ACTORS.filter((a) => a.kind === "agent");

export const STATUSES: { id: TaskStatus; title: string }[] = [
  { id: "queued", title: "Queued" },
  { id: "running", title: "Running" },
  { id: "review", title: "In review" },
  { id: "merged", title: "Merged" },
];
export const STATUS_TITLE = Object.fromEntries(STATUSES.map((s) => [s.id, s.title])) as Record<TaskStatus, string>;
export const PRIORITY_TITLE: Record<Priority, string> = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" };

const c = (id: string, text: string, done = false): Criterion => ({ id, text, done });

export const TASKS: Task[] = [
  {
    id: "API-212",
    repo: "api",
    title: "Split recurring transactions into their own ledger table",
    status: "running",
    priority: "high",
    assignee: "atlas",
    spec: "recurring-ledger",
    updated: 6,
    started: 23,
    cost: 0.42,
    criteria: [c("rl1", "A rent payment set to monthly lands once per month, even across a time zone change", true), c("rl2", "Editing one occurrence never changes the ones before it"), c("rl3", "The old table keeps working until the migration flag is off")],
  },
  {
    id: "API-215",
    repo: "api",
    title: "Return money as integer cents from every budget endpoint",
    status: "review",
    priority: "normal",
    assignee: "nova",
    spec: "money-integers",
    updated: 18,
    criteria: [c("mi1", "No endpoint returns a float for an amount", true), c("mi2", "Amounts carry their currency code beside them", true), c("mi3", "The web app shows the same totals before and after", true), c("mi4", "Old clients get a deprecation header, not an error", true)],
  },
  { id: "API-219", repo: "api", title: "Rate-limit the bank sync webhook per account", status: "queued", priority: "high", assignee: "priya", updated: 95, criteria: [c("w1", "More than 30 calls a minute from one account get a 429"), c("w2", "A retried delivery with the same id is ignored")] },
  { id: "API-207", repo: "api", title: "Page through the transactions export with cursors", status: "merged", priority: "normal", assignee: "atlas", updated: 1480, criteria: [c("x1", "Exports of 200k rows finish without a timeout", true), c("x2", "A cursor survives a new row being inserted", true)] },
  {
    id: "WEB-341",
    repo: "web",
    title: "Drag a budget envelope's leftover into next month",
    status: "running",
    priority: "normal",
    assignee: "sable",
    updated: 2,
    started: 41,
    cost: 0.67,
    waiting: "Run the database migration on the preview branch",
    criteria: [c("e1", "Dropping on a month moves only what is left, not the whole envelope", true), c("e2", "Keyboard users can move it with the arrow keys and Enter", true), c("e3", "Undo puts the money back where it was")],
  },
  { id: "WEB-338", repo: "web", title: "Explain a failed bank sync in plain words", status: "review", priority: "high", assignee: "lin", updated: 44, criteria: [c("s1", "Every sync error maps to a sentence and a next step", true), c("s2", "The message names the bank and when it last worked", true)] },
  { id: "WEB-344", repo: "web", title: "Dark mode for the reports charts", status: "queued", priority: "low", assignee: "sable", updated: 300, criteria: [c("d1", "Every series keeps 3:1 contrast on the dark card"), c("d2", "Exported images follow the theme they were taken in")] },
  { id: "WEB-330", repo: "web", title: "A keyboard shortcuts sheet behind the question mark", status: "merged", priority: "low", assignee: "tomas", updated: 2900, criteria: [c("k1", "Every shortcut in the app is listed", true)] },
  {
    id: "MOB-118",
    repo: "mobile",
    title: "Keep receipts taken offline and upload them later",
    status: "running",
    priority: "urgent",
    assignee: "nova",
    spec: "offline-receipts",
    updated: 1,
    started: 12,
    cost: 0.19,
    criteria: [c("or1", "A receipt photographed in airplane mode shows as waiting", true), c("or2", "It uploads by itself within a minute of the signal coming back"), c("or3", "Retries back off to at most ten minutes apart"), c("or4", "Nothing is uploaded twice if the app is killed mid-upload")],
  },
  { id: "MOB-121", repo: "mobile", title: "Ask for face unlock after five minutes away", status: "queued", priority: "normal", assignee: "tomas", updated: 210, criteria: [c("f1", "The timer counts from the app going to the background"), c("f2", "A failed unlock falls back to the passcode")] },
  { id: "MOB-115", repo: "mobile", title: "Stop a double tap on Save from splitting a bill twice", status: "merged", priority: "high", assignee: "nova", updated: 760, criteria: [c("b1", "Save turns into a spinner on the first tap", true), c("b2", "The server drops a repeated split by its request id", true)] },
  {
    id: "INF-061",
    repo: "infra",
    title: "Restore last night's ledger backup into a scratch database, every night",
    status: "review",
    priority: "high",
    assignee: "atlas",
    spec: "restore-drill",
    updated: 31,
    criteria: [c("rd1", "The drill starts at 03:00 and is done before 04:00", true), c("rd2", "Row counts are compared table by table against production", true), c("rd3", "A mismatch pages whoever is on call", true)],
  },
  { id: "INF-064", repo: "infra", title: "Move preview deploys to the smaller runner", status: "queued", priority: "low", assignee: "priya", updated: 520, criteria: [c("p1", "Preview builds stay under six minutes")] },
  { id: "INF-058", repo: "infra", title: "Rotate the bank sync signing key", status: "merged", priority: "urgent", assignee: "priya", updated: 4100, criteria: [c("r1", "The old key keeps verifying for 24 hours", true), c("r2", "The new key is only in the secret store", true)] },
];

export const SPECS: Spec[] = [
  {
    id: "recurring-ledger",
    title: "Recurring ledger",
    repo: "api",
    owner: "priya",
    status: "approved",
    edited: 140,
    task: "API-212",
    check: "go test ./ledger/recurring/...",
    summary: "Recurring payments get a table of their own, so a rule and the money it moved can never disagree.",
    sections: [
      { title: "Why", body: "Today a recurring payment is a normal transaction with a flag, and editing the rule rewrites history. Households notice when last March's rent changes." },
      { title: "Behaviour", bullets: ["A rule has a start, a cadence and an optional end; occurrences are written when they fall due.", "Occurrences are ordinary ledger rows that point back at their rule.", "Changing a rule only changes occurrences that have not happened yet."] },
      { title: "Out of scope", bullets: ["Rules that depend on another rule (pay the card after salary lands).", "Moving rules between households."] },
    ],
  },
  {
    id: "money-integers",
    title: "Money as integer cents",
    repo: "api",
    owner: "lin",
    status: "approved",
    edited: 1900,
    task: "API-215",
    check: "npm run test:contract -- budgets",
    summary: "Every amount travels as whole cents with its currency, never as a decimal.",
    sections: [
      { title: "Why", body: "Floats rounded a shared bill to $33.330000001 in one report and to $33.33 in another. Integers end that." },
      { title: "Behaviour", bullets: ["Amounts are objects: { cents, currency }.", "Clients older than 3.2 still get decimals for one release, marked deprecated."] },
    ],
  },
  {
    id: "offline-receipts",
    title: "Offline receipts",
    repo: "mobile",
    owner: "tomas",
    status: "approved",
    edited: 380,
    task: "MOB-118",
    failing: [{ id: "or3", output: "expected ≤ 600s between retries, got 1800s", reason: "the backoff tops out at 30 minutes" }],
    check: "flutter test test/receipts",
    summary: "A receipt photographed without signal is kept on the phone and uploaded on its own once the phone is back online.",
    sections: [
      { title: "Why", body: "People photograph receipts in shops with no signal and lose them. A third of failed uploads last month were offline." },
      { title: "Behaviour", bullets: ["The photo and its fields are saved before any network call.", "A small queue uploads in order and survives the app being closed.", "The receipt shows Waiting until the server has it."] },
      { title: "Out of scope", bullets: ["Editing a receipt while it waits."] },
    ],
  },
  {
    id: "restore-drill",
    title: "Nightly restore drill",
    repo: "infra",
    owner: "priya",
    status: "draft",
    edited: 55,
    task: "INF-061",
    check: "make drill-dry-run",
    summary: "A backup is only real once it has been restored. Do it every night, somewhere harmless.",
    sections: [
      { title: "Why", body: "We have never restored the ledger from a backup. The first time should not be an outage." },
      { title: "Behaviour", bullets: ["A scratch database is made from last night's snapshot.", "Counts and checksums are compared with production, then the scratch copy is dropped."] },
    ],
  },
];
export const SPEC_BY_ID = Object.fromEntries(SPECS.map((s) => [s.id, s])) as Record<string, Spec>;

export const NODES: GraphNode[] = [
  { id: "s-recurring", kind: "spec", label: "Recurring ledger", x: 300, y: 150, summary: SPECS[0].summary, ref: "recurring-ledger" },
  { id: "s-money", kind: "spec", label: "Money as integer cents", x: 560, y: 90, summary: SPECS[1].summary, ref: "money-integers" },
  { id: "s-offline", kind: "spec", label: "Offline receipts", x: 760, y: 330, summary: SPECS[2].summary, ref: "offline-receipts" },
  { id: "s-drill", kind: "spec", label: "Nightly restore drill", x: 210, y: 420, summary: SPECS[3].summary, ref: "restore-drill" },
  { id: "t-212", kind: "task", label: "API-212 Recurring table", x: 420, y: 250, summary: "Atlas is splitting recurring payments out of the ledger.", ref: "API-212" },
  { id: "t-215", kind: "task", label: "API-215 Integer cents", x: 680, y: 190, summary: "Waiting for review: every budget endpoint returns cents.", ref: "API-215" },
  { id: "t-118", kind: "task", label: "MOB-118 Offline queue", x: 860, y: 450, summary: "Nova is building the receipt upload queue.", ref: "MOB-118" },
  { id: "t-061", kind: "task", label: "INF-061 Restore drill", x: 380, y: 470, summary: "Waiting for review: the nightly restore job.", ref: "INF-061" },
  { id: "t-338", kind: "task", label: "WEB-338 Sync errors", x: 640, y: 420, summary: "Plain-word messages when a bank sync fails.", ref: "WEB-338" },
  { id: "d-cents", kind: "decision", label: "Cents, never floats", x: 470, y: 40, summary: "Decided in March after the shared-bill rounding report. Applies to storage, APIs and exports." },
  { id: "d-household", kind: "decision", label: "One ledger per household", x: 110, y: 250, summary: "A person in two households has two ledgers; nothing is shared across them." },
  { id: "d-idempotent", kind: "decision", label: "Syncs are safe to repeat", x: 860, y: 230, summary: "Bank sync and uploads carry an id, and a repeat with the same id changes nothing." },
  { id: "m-ledger", kind: "module", label: "ledger", x: 300, y: 300, summary: "Rows of money in and out, per household. Owned by marlow-api." },
  { id: "m-sync", kind: "module", label: "bank-sync", x: 560, y: 320, summary: "Pulls transactions from banks every four hours and on demand." },
  { id: "m-receipts", kind: "module", label: "receipts", x: 900, y: 120, summary: "Receipt photos, the fields read from them and their upload queue." },
];

export const EDGES: GraphEdge[] = [
  { from: "t-212", to: "s-recurring", rel: "implements" },
  { from: "t-215", to: "s-money", rel: "implements" },
  { from: "t-118", to: "s-offline", rel: "implements" },
  { from: "t-061", to: "s-drill", rel: "implements" },
  { from: "d-cents", to: "s-money", rel: "constrains" },
  { from: "d-cents", to: "s-recurring", rel: "constrains" },
  { from: "d-household", to: "s-recurring", rel: "constrains" },
  { from: "d-idempotent", to: "s-offline", rel: "constrains" },
  { from: "d-idempotent", to: "m-sync", rel: "constrains" },
  { from: "d-cents", to: "m-ledger", rel: "constrains" },
  { from: "t-212", to: "m-ledger", rel: "touches" },
  { from: "t-061", to: "m-ledger", rel: "touches" },
  { from: "t-338", to: "m-sync", rel: "touches" },
  { from: "t-118", to: "m-receipts", rel: "touches" },
  { from: "t-215", to: "m-ledger", rel: "touches" },
  { from: "m-sync", to: "m-ledger", rel: "depends on" },
  { from: "s-offline", to: "m-receipts", rel: "depends on" },
];

export const KIND_TITLE: Record<NodeKind, string> = { spec: "Spec", task: "Task", decision: "Decision", module: "Module" };

/* ── Activity history (deterministic, so server and browser agree) ── */

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Three-hour slots: 00:00, 03:00 … 21:00. */
export const HOURS = Array.from({ length: 8 }, (_, i) => `${String(i * 3).padStart(2, "0")}:00`);

/** A small seeded generator: the same numbers on every render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Agent runs per weekday and three-hour slot. Agents run around the clock but follow the team's working hours (09 to 18). */
export function activityGrid(days: number, seed: number): number[][] {
  const rand = seeded(seed);
  const scale = days / 7;
  return WEEKDAYS.map((_, d) =>
    HOURS.map((__, h) => {
      const work = h >= 3 && h <= 5 ? 1 : h === 2 || h === 6 ? 0.55 : 0.18;
      const weekday = d < 5 ? 1 : 0.35;
      return Math.round((2 + rand() * 3 + work * weekday * 14) * scale * (0.8 + rand() * 0.4));
    }),
  );
}

export const WEEKS = ["Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7", "Dec 14"];
/** Tasks merged per week, per repository. */
export const MERGED_BY_WEEK = WEEKS.map((week, i) => ({
  week,
  api: [3, 4, 2, 5, 4, 6, 5, 7][i],
  web: [2, 3, 4, 3, 5, 4, 6, 5][i],
  mobile: [1, 2, 1, 3, 2, 2, 4, 3][i],
  infra: [1, 0, 2, 1, 1, 2, 1, 2][i],
}));

export const TASK_PREFIX: Record<RepoId, string> = { api: "API", web: "WEB", mobile: "MOB", infra: "INF" };
const half = (n: number) => Math.round(n * 2) / 2;

/** The repository's last eight merges, oldest first: hours each one waited in the queue, ran and sat in review. */
export function cycleOf(repo: RepoId) {
  const r = REPO_BY_ID[repo];
  const rand = seeded(REPOS.indexOf(r) * 97 + 11);
  return Array.from({ length: 8 }, (_, i) => ({
    task: `${TASK_PREFIX[repo]}-${String(r.lastMerged - 7 + i).padStart(3, "0")}`,
    queued: half(1 + rand() * 18),
    running: half(0.5 + rand() * 5),
    review: half(0.5 + rand() * 9),
  }));
}

export interface CiRun {
  /** Run number on main. */
  n: number;
  minutes: number;
  outcome: "pass" | "fail" | "running";
}

/** The last 30 CI runs on main, oldest first; the newest one matches the repository's CI state. */
export function ciRunsOf(repo: RepoId): CiRun[] {
  const r = REPO_BY_ID[repo];
  const rand = seeded(REPOS.indexOf(r) * 131 + 7);
  return Array.from({ length: 30 }, (_, i) => {
    const minutes = Math.round(r.ciMinutes * (0.75 + rand() * 0.6) * 10) / 10;
    const pass = rand() * 100 < r.ciGreen;
    const outcome = i < 29 ? (pass ? "pass" : "fail") : r.ci === "running" ? "running" : r.ci === "failing" ? "fail" : "pass";
    return { n: 1800 + REPOS.indexOf(r) * 400 + i, minutes, outcome };
  });
}

/** Per agent over the last 30 days: hours worked, tasks merged and dollars spent. */
export const AGENT_MONTH = [
  { agent: "atlas", hours: 64, merged: 19, spend: 41.2 },
  { agent: "nova", hours: 52, merged: 17, spend: 28.6 },
  { agent: "sable", hours: 31, merged: 8, spend: 19.9 },
];

/* ── Helpers ── */

/** "4m ago", "2h ago", "3d ago". */
export function ago(min: number) {
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  if (min < 60 * 24) return `${Math.round(min / 60)}h ago`;
  return `${Math.round(min / (60 * 24))}d ago`;
}

export const usd = (n: number) => `$${n.toFixed(2)}`;
