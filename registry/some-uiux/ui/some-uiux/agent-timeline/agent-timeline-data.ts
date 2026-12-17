/** @registry part-of="agent-timeline" */
/** Types, the sample run and the pure maths of Agent Timeline: normalising a run, ticks, totals. No React. */
import { AGENT_PALETTE } from "@/lib/some-uiux/status";

export type StepKind = "think" | "tool" | "wait";

export interface TimelineAgent {
  id: string;
  label: string;
  /** Shorter label for narrow cards (under about 520px). */
  short?: string;
  /** Model name, shown under the label. */
  model?: string;
  /** Any CSS colour. Defaults to the kit's agent palette in order. */
  color?: string;
  /** Blended price in USD per million tokens, for the cost counter. */
  price?: number;
}

export interface TimelineStep {
  id?: string;
  /** Agent id. */
  agent: string;
  kind: StepKind;
  /** Second at which it began, counted from 0. */
  start: number;
  /** Second at which it ended; missing while a live step is still open. */
  end?: number;
  /** What it did, in a few words. */
  title: string;
  /** One more line: an error, a result, a note. */
  detail?: string;
  /** Tool name for kind "tool". */
  tool?: string;
  tokens?: number;
  /** USD. Without it, tokens × the agent's price. */
  cost?: number;
  failed?: boolean;
  /** This call retries one that failed. */
  retry?: boolean;
}

export interface TimelineHandoff {
  from: string;
  to: string;
  /** Seconds from the start. */
  at: number;
  /** What was handed over. */
  note?: string;
}

export interface TimelineRun {
  title?: string;
  agents: TimelineAgent[];
  steps: TimelineStep[];
  handoffs?: TimelineHandoff[];
  /** Live runs: epoch ms the run started. */
  startedAt?: number;
}

export interface NStep extends TimelineStep {
  id: string;
  row: number;
  /** Index inside its row, by start. */
  col: number;
  end: number;
  open: boolean;
}

export interface NRun {
  agents: (TimelineAgent & { color: string })[];
  rows: NStep[][];
  steps: NStep[];
  handoffs: (TimelineHandoff & { fromRow: number; toRow: number; id: string })[];
  /** Seconds the axis covers. */
  duration: number;
  /** Last moment anything happens. */
  last: number;
}

/** Orders steps per agent and resolves open steps to `now` (seconds). Rows follow `agents`. */
export function normalizeRun(run: TimelineRun, now = 0): NRun {
  const agents = run.agents.map((a, i) => ({ ...a, color: a.color ?? AGENT_PALETTE[i % AGENT_PALETTE.length]! }));
  const rowOf = new Map(agents.map((a, i) => [a.id, i]));
  const rows: NStep[][] = agents.map(() => []);
  run.steps.forEach((s, i) => {
    const row = rowOf.get(s.agent);
    if (row === undefined) return;
    const end = s.end ?? Math.max(s.start, now);
    rows[row]!.push({ ...s, id: s.id ?? `s${i}`, row, col: 0, end, open: s.end === undefined });
  });
  for (const r of rows) {
    r.sort((a, b) => a.start - b.start);
    r.forEach((s, i) => (s.col = i));
  }
  const handoffs = (run.handoffs ?? [])
    .map((h, i) => ({ ...h, id: `h${i}`, fromRow: rowOf.get(h.from) ?? -1, toRow: rowOf.get(h.to) ?? -1 }))
    .filter((h) => h.fromRow >= 0 && h.toRow >= 0 && h.fromRow !== h.toRow);
  const steps = rows.flat();
  const last = Math.max(0, now, ...steps.map((s) => s.end), ...handoffs.map((h) => h.at));
  return { agents, rows, steps, handoffs, duration: Math.max(1, last), last };
}

/** A calm axis length for a live run: the next multiple of 5 s with a little room. */
export const liveAxis = (t: number) => Math.max(10, Math.ceil((t + 1.5) / 5) * 5);

/** Tick step (1, 2, 5, 10, 20, 30, 60 s…) giving about `want` ticks. */
export function tickStep(duration: number, want = 5): number {
  const raw = duration / want;
  for (const s of [0.5, 1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600]) if (s >= raw) return s;
  return 600;
}

/** How far into a step the clock is, 0..1. */
export const progressOf = (s: { start: number; end: number }, t: number) => (s.end <= s.start ? (t >= s.start ? 1 : 0) : Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start))));

/** Tokens and cost up to time t, counting each step in proportion to how far it has run. */
export function totalsAt(run: NRun, t: number): { tokens: number; cost: number } {
  let tokens = 0;
  let cost = 0;
  for (const s of run.steps) {
    const p = progressOf(s, t);
    if (!p) continue;
    const tk = (s.tokens ?? 0) * p;
    tokens += tk;
    cost += s.cost !== undefined ? s.cost * p : (tk * (run.agents[s.row]!.price ?? 0)) / 1e6;
  }
  return { tokens: Math.round(tokens), cost };
}

/** Work time if one agent did every non-waiting step one after another, against the run's length. */
export function speedup(run: NRun): number {
  const work = run.steps.filter((s) => s.kind !== "wait").reduce((n, s) => n + (s.end - s.start), 0);
  return run.last > 0 ? work / run.last : 1;
}

export const fmtSec = (t: number) => `${t.toFixed(1)} s`;
export const fmtUsd = (n: number) => (n < 0.1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`);
export const KIND_WORD: Record<StepKind, string> = { think: "Reasoning", tool: "Tool use", wait: "Waiting" };

/** The sample: a release-notes run where a lead splits the work across three helpers. */
export const SAMPLE_RUN: TimelineRun = {
  title: "Release notes for v4.2",
  agents: [
    { id: "lead", label: "Lead", model: "Atlas Max 5", price: 9 },
    { id: "scout", label: "Change scout", short: "Scout", model: "Atlas Mini 5", price: 0.6 },
    { id: "shots", label: "Screenshotter", short: "Shots", model: "Nova 5", price: 1.2 },
    { id: "editor", label: "Copy editor", short: "Editor", model: "Lumen 2 Pro", price: 2.5 },
  ],
  steps: [
    { agent: "lead", kind: "think", start: 0, end: 1.6, title: "Split the release into three jobs", tokens: 900 },
    { agent: "lead", kind: "wait", start: 1.6, end: 14.8, title: "Waiting on the helpers" },
    { agent: "lead", kind: "think", start: 14.8, end: 17.2, title: "Merged notes and screens into one draft", tokens: 1400 },
    { agent: "lead", kind: "tool", tool: "Docs index", start: 17.2, end: 18.6, title: "Published the draft for review", tokens: 300 },
    { agent: "lead", kind: "think", start: 18.6, end: 19.4, title: "Wrote the summary for the channel", tokens: 520 },
    { agent: "scout", kind: "tool", tool: "Repo search", start: 2.0, end: 5.4, title: "Listed 46 merged changes since v4.1", tokens: 3100 },
    { agent: "scout", kind: "think", start: 5.4, end: 8.0, title: "Grouped them into 7 notes", tokens: 2200 },
    { agent: "scout", kind: "tool", tool: "Repo search", start: 8.0, end: 9.4, title: "Linked each note to its pull request", tokens: 640 },
    { agent: "shots", kind: "tool", tool: "Headless browser", start: 2.3, end: 4.0, title: "Opened the new settings page", detail: "Timed out after 1.7 s while the page was still loading", tokens: 800, failed: true },
    { agent: "shots", kind: "tool", tool: "Headless browser", start: 4.4, end: 7.9, title: "Captured 5 screens of the redesign", tokens: 1200, retry: true },
    { agent: "shots", kind: "tool", tool: "Image resize", start: 8.1, end: 11.3, title: "Framed and resized the screens", tokens: 400 },
    { agent: "editor", kind: "wait", start: 2.1, end: 9.6, title: "Waiting for the scout's notes" },
    { agent: "editor", kind: "think", start: 9.7, end: 12.9, title: "Tightened 7 notes to house style", tokens: 2600 },
    { agent: "editor", kind: "tool", tool: "Spellcheck", start: 12.9, end: 14.4, title: "Checked spelling and product names", tokens: 500 },
  ],
  handoffs: [
    { from: "lead", to: "scout", at: 1.7, note: "Collect the merged changes since v4.1" },
    { from: "lead", to: "shots", at: 1.9, note: "Screens of the settings redesign" },
    { from: "lead", to: "editor", at: 2.05, note: "Edit whatever the scout finds" },
    { from: "scout", to: "editor", at: 9.55, note: "7 grouped notes" },
    { from: "shots", to: "lead", at: 11.5, note: "5 framed screens" },
    { from: "editor", to: "lead", at: 14.6, note: "Edited notes" },
  ],
};
