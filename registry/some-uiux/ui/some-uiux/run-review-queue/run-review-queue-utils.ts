/**
 * Pure parts of Run Review Queue: the types, the count of a session, the eval cases a session exports and the
 * clock text of a run. toEvalCases and reviewProgress are exported so a server job or a summary can use them too.
 */
import type { Span } from "@/lib/some-uiux/types";

export interface ReviewTurn {
  /** "user" is the person (or caller); "agent" is the run's agent, shown with its name. */
  role: "user" | "agent";
  text: string;
  /** The tool calls the agent made in this turn, as spans. Failed ones are shown open. */
  tools?: Span[];
}

export interface ReviewRun {
  id: string;
  title: string;
  agent: string;
  /** Epoch ms. */
  createdAt: number;
  turns: ReviewTurn[];
  model?: string;
  durationMs?: number;
  costUsd?: number;
}

export type Grade = "up" | "down";

export interface RunReview {
  grade?: Grade;
  /** Ids of the error labels, for a bad run. */
  labels?: string[];
  /** The answer the agent should have given. */
  ideal?: string;
}

export interface ReviewLabel {
  id: string;
  label: string;
  description?: string;
}

export const DEFAULT_LABELS: ReviewLabel[] = [
  { id: "wrong-answer", label: "Wrong answer" },
  { id: "wrong-tool", label: "Wrong tool" },
  { id: "missed-step", label: "Missed a step" },
  { id: "made-something-up", label: "Made something up" },
  { id: "unsafe", label: "Unsafe" },
  { id: "tone", label: "Tone" },
];

/** The shape of an Eval Suite case. */
export interface EvalCase {
  id: string;
  title: string;
  input: string;
  expected: string;
  assertion: "judge";
  tags?: string[];
}

export type Reviews = Record<string, RunReview>;

/** The last thing the agent said in a run. */
export function finalAnswer(run: ReviewRun): string {
  for (let i = run.turns.length - 1; i >= 0; i--) {
    const t = run.turns[i]!;
    if (t.role === "agent" && t.text) return t.text;
  }
  return "";
}

/** What the person asked: the user turns, the first one when there is only one. */
export function question(run: ReviewRun): string {
  return run.turns
    .filter((t) => t.role === "user")
    .map((t) => t.text)
    .join("\n\n");
}

/**
 * The graded runs as eval cases. A good run's answer is what a pass looks like; a bad run's ideal answer is. A bad run
 * without an ideal answer is left out. `labels` turn label ids into their text for the tags (default: the ids).
 */
export function toEvalCases(runs: readonly ReviewRun[], reviews: Reviews, labels?: readonly ReviewLabel[]): EvalCase[] {
  const out: EvalCase[] = [];
  for (const run of runs) {
    const r = reviews[run.id];
    if (!r?.grade) continue;
    const expected = r.grade === "up" ? finalAnswer(run) : (r.ideal ?? "").trim();
    if (!expected) continue;
    const tags = [r.grade === "up" ? "good" : "bad", ...(r.labels ?? []).map((id) => labels?.find((l) => l.id === id)?.label ?? id)];
    out.push({ id: run.id, title: run.title, input: question(run), expected, assertion: "judge", tags });
  }
  return out;
}

export interface ReviewProgress {
  total: number;
  graded: number;
  good: number;
  bad: number;
  /** Bad runs without an ideal answer: they cannot be exported yet. */
  needIdeal: number;
}

/** How far a session is: counts over the runs `ids`. */
export function reviewProgress(ids: readonly string[], reviews: Reviews): ReviewProgress {
  let good = 0;
  let bad = 0;
  let needIdeal = 0;
  for (const id of ids) {
    const r = reviews[id];
    if (r?.grade === "up") good++;
    else if (r?.grade === "down") {
      bad++;
      if (!r.ideal?.trim()) needIdeal++;
    }
  }
  return { total: ids.length, graded: good + bad, good, bad, needIdeal };
}

/** "4m ago", "2h ago", "3d ago". */
export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** 6400 -> "6.4s", 750 -> "750ms", 75000 -> "1m 15s". */
export function duration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  return `${m}m ${Math.round((ms - m * 60_000) / 1000)}s`;
}
