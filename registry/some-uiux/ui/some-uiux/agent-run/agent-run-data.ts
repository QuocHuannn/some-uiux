"use client";
/**
 * Types, the sample script and the simulation behind Agent Run. The simulation is a pure stepper (`advanceRun`) driven
 * by one animation-frame clock in `useSimulatedRun`, so tests can play a script without a browser.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type AgentRunStepKind = "think" | "read" | "search" | "edit" | "terminal" | "test" | "review";
export type AgentRunStepStatus = "running" | "waiting" | "done" | "rejected" | "stopped";
export type AgentRunStatus = "idle" | "working" | "waiting" | "done" | "stopped";

export interface DiffLine {
  type: "add" | "del" | "ctx";
  /** Line number in the old file (removed and context lines). */
  old?: number;
  /** Line number in the new file (added and context lines). */
  new?: number;
  text: string;
}

export interface ChangedFile {
  path: string;
  status?: "added" | "modified" | "deleted";
  lines: DiffLine[];
}

export interface ProposedChange {
  id: string;
  /** One or two sentences: what the change does. */
  summary: string;
  files: ChangedFile[];
}

export interface AgentRunStep {
  id: string;
  kind: AgentRunStepKind;
  /** Your own glyph instead of the one for `kind`. */
  icon?: ReactNode;
  /** Present tense while it runs ("Reading"). */
  verb: string;
  /** What it acts on while it runs ("src/lib/posts.ts"). */
  target?: string;
  /** Past tense once done ("Read"). */
  doneVerb: string;
  /** What it acted on once done; defaults to `target`. */
  doneTarget?: string;
  status: AgentRunStepStatus;
  /** How long the step took, shown once it is done. */
  ms?: number;
  /** A counter shown while it runs ("8/11"). */
  progress?: { value: number; total: number };
  /** Tool input and output, shown in mono when the step is opened. */
  io?: { input: string; output?: string };
  /** A change the agent wants to write; the step waits for Approve or Reject. */
  change?: ProposedChange;
  /** The note a person sent back with Reject. */
  note?: string;
}

export interface AgentRunResult {
  /** The agent's closing message. */
  summary: string;
  files: { path: string; additions: number; deletions: number }[];
  checks: { label: string; passed: boolean }[];
}

export interface AgentRunState {
  status: AgentRunStatus;
  /** Time the agent spent working; time spent waiting for a person does not count. */
  elapsedMs: number;
  steps: AgentRunStep[];
  result?: AgentRunResult;
}

export interface PullRequest {
  number: number;
  url?: string;
}

/** One step of a simulated run. A step with `change` stops the run until someone approves or rejects it. */
export interface RunScriptStep extends Omit<AgentRunStep, "status" | "ms" | "progress" | "note"> {
  /** How long it runs. Ignored for approval steps. */
  ms: number;
  /** Counts 0 → total while it runs, for tests or files. */
  total?: number;
  /** The change proposed after one rejection; defaults to `change`. */
  revised?: ProposedChange;
}

export interface RunScript {
  steps: RunScriptStep[];
  result: AgentRunResult;
  /** The result when the revised change was approved; defaults to `result`. */
  revisedResult?: AgentRunResult;
}

/* ── Sample: a blog gets a reading-time label ── */

const POSTS: ChangedFile = {
  path: "src/lib/posts.ts",
  status: "modified",
  lines: [
    { type: "ctx", old: 8, new: 8, text: "export function toPost(raw: RawPost): Post {" },
    { type: "add", new: 9, text: "  const words = raw.body.trim().split(/\\s+/).length;" },
    { type: "ctx", old: 9, new: 10, text: "  return {" },
    { type: "ctx", old: 10, new: 11, text: "    ...raw," },
    { type: "del", old: 11, text: "    date: parseDate(raw.date)," },
    { type: "add", new: 12, text: "    date: parseDate(raw.date, raw.timezone)," },
    { type: "add", new: 13, text: "    minutes: Math.max(1, Math.round(words / 230))," },
    { type: "ctx", old: 12, new: 14, text: "  };" },
  ],
};

const POSTS_REVISED: ChangedFile = {
  path: "src/lib/posts.ts",
  status: "modified",
  lines: [
    { type: "ctx", old: 8, new: 8, text: "export function toPost(raw: RawPost): Post {" },
    { type: "add", new: 9, text: "  const prose = raw.body.replace(/```[\\s\\S]*?```/g, \" \");" },
    { type: "add", new: 10, text: "  const words = prose.trim().split(/\\s+/).length;" },
    { type: "ctx", old: 9, new: 11, text: "  return {" },
    { type: "ctx", old: 10, new: 12, text: "    ...raw," },
    { type: "add", new: 13, text: "    minutes: Math.max(1, Math.round(words / 230))," },
    { type: "ctx", old: 11, new: 14, text: "    date: parseDate(raw.date)," },
  ],
};

const HEADER: ChangedFile = {
  path: "src/components/post-header.tsx",
  status: "modified",
  lines: [
    { type: "ctx", old: 13, new: 13, text: '      <p className="post-meta">' },
    { type: "del", old: 14, text: "        {formatDate(post.date)}" },
    { type: "add", new: 14, text: "        {formatDate(post.date)} · {post.minutes} min" },
    { type: "ctx", old: 15, new: 15, text: "      </p>" },
  ],
};

const TEST: ChangedFile = {
  path: "src/lib/posts.test.ts",
  status: "modified",
  lines: [
    { type: "ctx", old: 31, new: 31, text: "});" },
    { type: "add", new: 32, text: "" },
    { type: "add", new: 33, text: 'it("rounds reading time and never shows zero", () => {' },
    { type: "add", new: 34, text: '  expect(toPost(raw("word ".repeat(700))).minutes).toBe(3);' },
    { type: "add", new: 35, text: '  expect(toPost(raw("hi")).minutes).toBe(1);' },
    { type: "add", new: 36, text: "});" },
  ],
};

export const sampleScript: RunScript = {
  steps: [
    { id: "baseline", kind: "test", verb: "Running", target: "the test suite first", doneVerb: "Ran", doneTarget: "the suite, 14 green", ms: 1600, total: 14, io: { input: "pnpm vitest run", output: "Test files  6 passed (6)\n     Tests  14 passed (14)" } },
    { id: "read-posts", kind: "read", verb: "Opening", target: "src/lib/posts.ts", doneVerb: "Opened", ms: 700, io: { input: "src/lib/posts.ts", output: "toPost(raw) maps markdown files to { slug, title, date, body, tags }" } },
    { id: "read-header", kind: "read", verb: "Opening", target: "src/components/post-header.tsx", doneVerb: "Opened", ms: 700, io: { input: "src/components/post-header.tsx", output: "PostHeader renders title, date and tags in .post-meta" } },
    {
      id: "plan",
      kind: "think",
      verb: "Deciding",
      target: "where minutes belong",
      doneVerb: "Decided",
      doneTarget: "to compute minutes in toPost",
      ms: 1200,
      io: { input: "Show an estimated reading time on every blog post.", output: "Compute minutes once in toPost, render them in the header, cover the rounding with a test." },
    },
    {
      id: "review",
      kind: "review",
      verb: "Preparing",
      target: "an edit",
      doneVerb: "Approved",
      doneTarget: "3 edited files",
      ms: 0,
      change: { id: "reading-time", summary: "toPost now adds minutes (words at 230 a minute, at least 1), the header prints them after the date, and one new test pins the rounding.", files: [POSTS, HEADER, TEST] },
      revised: { id: "reading-time-2", summary: "Same edit, except fenced code no longer counts as reading.", files: [POSTS_REVISED, HEADER, TEST] },
    },
    { id: "write", kind: "edit", verb: "Writing", target: "3 files", doneVerb: "Wrote", ms: 900 },
    { id: "types", kind: "terminal", verb: "Checking", target: "types", doneVerb: "Checked", doneTarget: "types, clean", ms: 1100, io: { input: "pnpm tsc --noEmit", output: "Done in 3.1s" } },
    { id: "tests", kind: "test", verb: "Running", target: "the suite again", doneVerb: "Ran", doneTarget: "the suite, 15 green", ms: 1900, total: 15, io: { input: "pnpm vitest run", output: "Test files  6 passed (6)\n     Tests  15 passed (15)" } },
  ],
  result: {
    summary: "Posts now carry their reading time, worked out once when a post is loaded and printed after the date. Short posts still say 1 min. Types are clean and the suite is green with one new test.",
    files: [
      { path: "src/lib/posts.ts", additions: 3, deletions: 1 },
      { path: "src/components/post-header.tsx", additions: 1, deletions: 1 },
      { path: "src/lib/posts.test.ts", additions: 5, deletions: 0 },
    ],
    checks: [
      { label: "15 tests green", passed: true },
      { label: "Types clean", passed: true },
    ],
  },
  revisedResult: {
    summary: "Posts now carry their reading time, worked out once when a post is loaded and printed after the date; fenced code is left out of the count. Types are clean and the suite is green with one new test.",
    files: [
      { path: "src/lib/posts.ts", additions: 3, deletions: 0 },
      { path: "src/components/post-header.tsx", additions: 1, deletions: 1 },
      { path: "src/lib/posts.test.ts", additions: 5, deletions: 0 },
    ],
    checks: [
      { label: "15 tests green", passed: true },
      { label: "Types clean", passed: true },
    ],
  },
};

/* ── Simulation ── */

export interface RunSim {
  state: AgentRunState;
  /** Script steps still to run; the first one is the step on screen. */
  queue: RunScriptStep[];
  /** Time spent in the current step. */
  stepMs: number;
  revisions: number;
}

export const idleSim = (): RunSim => ({ state: { status: "idle", elapsedMs: 0, steps: [] }, queue: [], stepMs: 0, revisions: 0 });

const toStep = (s: RunScriptStep, status: AgentRunStepStatus): AgentRunStep => ({
  id: s.id,
  kind: s.kind,
  icon: s.icon,
  verb: s.verb,
  target: s.target,
  doneVerb: s.doneVerb,
  doneTarget: s.doneTarget,
  io: s.io,
  change: s.change,
  status,
  progress: s.total ? { value: 0, total: s.total } : undefined,
});

/** Puts the head of the queue on screen, or finishes the run when the queue is empty. */
function enter(sim: RunSim, script: RunScript): RunSim {
  const next = sim.queue[0];
  if (!next) {
    return { ...sim, stepMs: 0, state: { ...sim.state, status: "done", result: sim.revisions ? (script.revisedResult ?? script.result) : script.result } };
  }
  const waiting = !!next.change;
  return { ...sim, stepMs: 0, state: { ...sim.state, status: waiting ? "waiting" : "working", steps: [...sim.state.steps, toStep(next, waiting ? "waiting" : "running")] } };
}

export function startRun(script: RunScript): RunSim {
  return enter({ ...idleSim(), queue: script.steps }, script);
}

const patchLast = (steps: AgentRunStep[], patch: Partial<AgentRunStep>) => steps.map((s, i) => (i === steps.length - 1 ? { ...s, ...patch } : s));

/** Moves the run on by `dt` ms of working time. Steps that finish hand over to the next one in the same call. */
export function advanceRun(sim: RunSim, script: RunScript, dt: number): RunSim {
  let s = sim;
  let left = dt;
  while (left > 0 && s.state.status === "working") {
    const head = s.queue[0];
    if (!head) return enter(s, script);
    const need = head.ms - s.stepMs;
    const used = Math.min(need, left);
    left -= used;
    const stepMs = s.stepMs + used;
    const elapsedMs = s.state.elapsedMs + used;
    if (stepMs < head.ms) {
      const progress = head.total ? { value: Math.min(head.total, Math.floor((head.total * stepMs) / head.ms)), total: head.total } : undefined;
      const last = s.state.steps[s.state.steps.length - 1];
      const steps = progress && last?.progress?.value !== progress.value ? patchLast(s.state.steps, { progress }) : s.state.steps;
      s = { ...s, stepMs, state: { ...s.state, elapsedMs, steps } };
    } else {
      const steps = patchLast(s.state.steps, { status: "done", ms: head.ms, progress: undefined });
      s = enter({ ...s, queue: s.queue.slice(1), state: { ...s.state, elapsedMs, steps } }, script);
    }
  }
  return s;
}

export function approveRun(sim: RunSim, script: RunScript): RunSim {
  if (sim.state.status !== "waiting") return sim;
  const steps = patchLast(sim.state.steps, { status: "done" });
  return enter({ ...sim, queue: sim.queue.slice(1), state: { ...sim.state, steps } }, script);
}

/** Sends the waiting change back. The first time the agent revises it; the second time the run stops. */
export function rejectRun(sim: RunSim, script: RunScript, note: string): RunSim {
  const head = sim.queue[0];
  if (sim.state.status !== "waiting" || !head) return sim;
  const steps = patchLast(sim.state.steps, { status: "rejected", note });
  if (sim.revisions >= 1) return { ...sim, queue: [], state: { ...sim.state, status: "stopped", steps } };
  const revise: RunScriptStep = { id: `${head.id}-revise`, kind: "think", verb: "Revising", target: "the change", doneVerb: "Revised", ms: 1500, io: { input: note || "No note", output: (head.revised ?? head.change)?.summary } };
  const again: RunScriptStep = { ...head, id: `${head.id}-2`, change: head.revised ?? head.change };
  return enter({ ...sim, revisions: sim.revisions + 1, queue: [revise, again, ...sim.queue.slice(1)], state: { ...sim.state, steps } }, script);
}

/** Runs everything up to the next approval (or the end) at once. */
export function skipToGate(sim: RunSim, script: RunScript): RunSim {
  return advanceRun(sim, script, Number.MAX_SAFE_INTEGER);
}

export function stopRun(sim: RunSim): RunSim {
  if (sim.state.status !== "working" && sim.state.status !== "waiting") return sim;
  return { ...sim, queue: [], state: { ...sim.state, status: "stopped", steps: patchLast(sim.state.steps, { status: "stopped", progress: undefined }) } };
}

/** Steps commit at most this often while the clock runs (the timer and progress counters). */
const COMMIT_MS = 40;

/**
 * Drives a RunScript from a single requestAnimationFrame loop. The clock only ticks while `running` is true (on screen, tab
 * visible) and the run is working, so it stops while a change waits for a person. Time steps are capped at 64ms, so a
 * throttled tab never jumps a step.
 */
export function useSimulatedRun(script: RunScript, { running }: { running: boolean }) {
  const [sim, setSim] = useState<RunSim>(idleSim);
  const live = useRef(sim);
  const scriptRef = useRef(script);
  useEffect(() => {
    scriptRef.current = script;
  }, [script]);

  const commit = useCallback((next: RunSim) => {
    live.current = next;
    setSim(next);
  }, []);

  const working = sim.state.status === "working";
  useEffect(() => {
    if (!running || !working) return;
    let raf = 0;
    let last = performance.now();
    let since = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      since += dt;
      const next = advanceRun(live.current, scriptRef.current, dt);
      const changed = next.state.steps.length !== live.current.state.steps.length || next.state.status !== live.current.state.status;
      live.current = next;
      if (changed || since >= COMMIT_MS) {
        since = 0;
        setSim(next);
      }
      if (next.state.status === "working") raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      // Keep what the clock reached so a pause never rewinds the timer.
      setSim(live.current);
    };
  }, [running, working]);

  const start = useCallback(() => commit(startRun(scriptRef.current)), [commit]);
  const restart = start;
  const approve = useCallback(() => commit(approveRun(live.current, scriptRef.current)), [commit]);
  const reject = useCallback((note: string) => commit(rejectRun(live.current, scriptRef.current, note)), [commit]);
  const skip = useCallback(() => commit(skipToGate(live.current, scriptRef.current)), [commit]);
  const stop = useCallback(() => commit(stopRun(live.current)), [commit]);
  return { state: sim.state, start, restart, approve, reject, skip, stop };
}
