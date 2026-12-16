/**
 * Types, sample data and the demo script for Agent Tasks. The demo moves a task through queued, setting up and
 * running steps to ready for review on one chained timer per task.
 */

export type AgentTaskStatus = "queued" | "setting-up" | "running" | "ready" | "merged" | "failed" | "cancelled";

export interface AgentTaskStep {
  text: string;
  state: "done" | "active" | "failed";
  /** How long the step took, once done. */
  seconds?: number;
}

export interface AgentTaskFile {
  path: string;
  additions: number;
  deletions: number;
  status?: "added" | "modified" | "deleted";
}

export interface AgentTaskCheck {
  name: string;
  state: "passed" | "failed" | "pending";
}

export interface PullRequestRef {
  number: number;
  url?: string;
  state?: "open" | "merged";
}

export interface AgentTask {
  id: string;
  title: string;
  repo: string;
  branch: string;
  baseBranch?: string;
  /** An id from `models`. */
  model: string;
  status: AgentTaskStatus;
  /** Epoch ms. */
  startedAt: number;
  finishedAt?: number;
  /** The live line while it runs. */
  step?: string;
  steps?: AgentTaskStep[];
  files?: AgentTaskFile[];
  checks?: AgentTaskCheck[];
  pullRequest?: PullRequestRef;
  /** Why it failed. */
  error?: string;
}

export interface AgentRepository {
  name: string;
  branches: string[];
  defaultBranch: string;
}

export interface AgentModel {
  id: string;
  name: string;
  /** Shorter name for the chip. */
  short?: string;
}

export interface StartRequest {
  prompt: string;
  repo: string;
  branch: string;
  model: string;
}

export type AgentTaskFilter = "all" | "active" | "review" | "closed";

export const FILTER_OF: Record<AgentTaskStatus, Exclude<AgentTaskFilter, "all">> = {
  queued: "active",
  "setting-up": "active",
  running: "active",
  failed: "active",
  ready: "review",
  merged: "closed",
  cancelled: "closed",
};

export const isLive = (s: AgentTaskStatus) => s === "queued" || s === "setting-up" || s === "running";

export const sampleRepositories: AgentRepository[] = [
  { name: "transit/fares", branches: ["main", "release/24.12"], defaultBranch: "main" },
  { name: "transit/ios", branches: ["develop", "main"], defaultBranch: "develop" },
  { name: "transit/data-jobs", branches: ["main"], defaultBranch: "main" },
  { name: "transit/site", branches: ["main", "preview"], defaultBranch: "main" },
];

export const sampleModels: AgentModel[] = [
  { id: "kestrel-k2", name: "Kestrel K2" },
  { id: "lumen-4-pro", name: "Lumen 4 Pro", short: "Lumen 4" },
  { id: "nova-5", name: "Nova 5" },
  { id: "corvid-mini", name: "Corvid Mini" },
];

/** A fixed clock for the server render; the demo rebases on the real clock after mount. */
export const SAMPLE_EPOCH = Date.UTC(2026, 11, 16, 9, 0, 0);

export function sampleTasks(now: number): AgentTask[] {
  const ago = (s: number) => now - s * 1000;
  return [
    {
      id: "fare-tests",
      title: "Port the fare calculator tests to the new test runner",
      repo: "transit/fares",
      branch: "agent/fare-tests-runner",
      baseBranch: "main",
      model: "kestrel-k2",
      status: "running",
      startedAt: ago(131),
      step: "Converting packages/fares/zones.test.ts",
      steps: [
        { text: "Set up the environment", state: "done", seconds: 41 },
        { text: "Read the old test config", state: "done", seconds: 9 },
        { text: "Converted 6 of 14 test files", state: "done", seconds: 58 },
        { text: "Converting packages/fares/zones.test.ts", state: "active" },
      ],
    },
    {
      id: "gtfs",
      title: "Bump the timetable parser and fix the stop-name encoding",
      repo: "transit/data-jobs",
      branch: "agent/parser-stop-names",
      baseBranch: "main",
      model: "nova-5",
      status: "failed",
      startedAt: ago(1460),
      finishedAt: ago(1388),
      error: "Setup stopped: the image has no Python 3.13.",
      steps: [
        { text: "Pulled the base image", state: "done", seconds: 22 },
        { text: "Install Python 3.13", state: "failed", seconds: 50 },
      ],
    },
    {
      id: "dark-map",
      title: "Add a dark map style for night mode",
      repo: "transit/ios",
      branch: "agent/dark-map-style",
      baseBranch: "develop",
      model: "lumen-4-pro",
      status: "ready",
      startedAt: ago(3110),
      finishedAt: ago(2402),
      steps: [
        { text: "Set up the environment", state: "done", seconds: 64 },
        { text: "Found the map style loader", state: "done", seconds: 21 },
        { text: "Drew the night palette from the design tokens", state: "done", seconds: 187 },
        { text: "Wired the style to the system appearance", state: "done", seconds: 140 },
        { text: "Ran 212 UI tests", state: "done", seconds: 296 },
      ],
      files: [
        { path: "Transit/Map/MapStyle+Night.swift", additions: 71, deletions: 0, status: "added" },
        { path: "Transit/Map/MapStyleLoader.swift", additions: 14, deletions: 9, status: "modified" },
        { path: "Transit/Resources/night-style.json", additions: 9, deletions: 0, status: "added" },
        { path: "TransitTests/MapStyleTests.swift", additions: 2, deletions: 3, status: "modified" },
      ],
      checks: [
        { name: "Build", state: "passed" },
        { name: "UI tests", state: "passed" },
        { name: "Lint", state: "passed" },
      ],
    },
    {
      id: "alert-banner",
      title: "Translate the service alert banner into Spanish and Tagalog",
      repo: "transit/site",
      branch: "agent/alert-banner-i18n",
      baseBranch: "main",
      model: "corvid-mini",
      status: "merged",
      startedAt: ago(86400 + 940),
      finishedAt: ago(86400 + 610),
      steps: [
        { text: "Set up the environment", state: "done", seconds: 30 },
        { text: "Collected 18 banner strings", state: "done", seconds: 12 },
        { text: "Added es and tl message files", state: "done", seconds: 211 },
        { text: "Ran the site tests", state: "done", seconds: 77 },
      ],
      files: [
        { path: "messages/es/alerts.json", additions: 18, deletions: 0, status: "added" },
        { path: "messages/tl/alerts.json", additions: 18, deletions: 0, status: "added" },
        { path: "src/components/alert-banner.tsx", additions: 3, deletions: 2, status: "modified" },
      ],
      checks: [
        { name: "Tests", state: "passed" },
        { name: "Preview deploy", state: "passed" },
      ],
      pullRequest: { number: 208, state: "merged" },
    },
  ];
}

/* ── Demo script ── */

export interface DemoPhase {
  /** Delay before this phase applies, ms. */
  after: number;
  apply: (t: AgentTask, now: number) => AgentTask;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .split("-")
    .slice(0, 4)
    .join("-") || "task";

export const branchFor = (prompt: string) => `agent/${slug(prompt)}`;

/** Adds a step: the previous active one is marked done with how long it took. */
function nextStep(t: AgentTask, text: string, now: number, took: number): AgentTask {
  const steps = (t.steps ?? []).map((s) => (s.state === "active" ? { ...s, state: "done" as const, seconds: took } : s));
  return { ...t, status: "running", step: text, steps: [...steps, { text, state: "active" }], startedAt: t.startedAt || now };
}

/**
 * The phases a demo task goes through. The running steps and the result are derived from the prompt so a task looks
 * the same every time it runs.
 */
export function demoPhases(prompt: string): DemoPhase[] {
  const n = prompt.length;
  const files = 2 + (n % 4);
  const words = prompt.split(/\s+/).filter(Boolean);
  const topic = words.slice(0, 3).join(" ").toLowerCase();
  return [
    { after: 1200, apply: (t) => ({ ...t, status: "setting-up", step: "Setting up the environment", steps: [{ text: "Setting up the environment", state: "active" }] }) },
    { after: 2200, apply: (t, now) => nextStep(t, "Reading the repository", now, 2) },
    { after: 2000, apply: (t, now) => nextStep(t, `Planning: ${topic || "the change"}`, now, 2) },
    { after: 2400, apply: (t, now) => nextStep(t, `Editing ${files} files`, now, 2) },
    { after: 2600, apply: (t, now) => nextStep(t, "Running tests", now, 3) },
    {
      after: 2800,
      apply: (t, now) => {
        const steps = (t.steps ?? []).map((s) => (s.state === "active" ? { ...s, state: "done" as const, seconds: 3 } : s));
        const fileList: AgentTaskFile[] = Array.from({ length: files }, (_, i) => ({
          path: i === 0 ? `src/${slug(prompt)}.ts` : i === files - 1 ? `tests/${slug(prompt)}.test.ts` : `src/lib/part-${i}.ts`,
          additions: 6 + ((n * (i + 3)) % 40),
          deletions: i === 0 ? 0 : (n * (i + 1)) % 9,
          status: i === 0 || i === files - 1 ? "added" : "modified",
        }));
        return { ...t, status: "ready", step: undefined, finishedAt: now, steps, files: fileList, checks: [{ name: "Tests", state: "passed" }, { name: "Types", state: "passed" }] };
      },
    },
  ];
}

/** The rest of the running sample task. */
export const sampleRunningPhases: DemoPhase[] = [
  { after: 3200, apply: (t, now) => nextStep(t, "Converting packages/fares/transfers.test.ts", now, 14) },
  { after: 3600, apply: (t, now) => nextStep(t, "Running 96 fare tests", now, 16) },
  {
    after: 4200,
    apply: (t, now) => ({
      ...t,
      status: "ready",
      step: undefined,
      finishedAt: now,
      steps: (t.steps ?? []).map((s) => (s.state === "active" ? { ...s, state: "done" as const, seconds: 19 } : s)),
      files: [
        { path: "packages/fares/vitest.config.ts", additions: 22, deletions: 0, status: "added" },
        { path: "packages/fares/zones.test.ts", additions: 31, deletions: 34, status: "modified" },
        { path: "packages/fares/transfers.test.ts", additions: 18, deletions: 21, status: "modified" },
        { path: "packages/fares/jest.config.js", additions: 0, deletions: 17, status: "deleted" },
      ],
      checks: [
        { name: "Tests", state: "passed" },
        { name: "Types", state: "passed" },
      ],
    }),
  },
];
