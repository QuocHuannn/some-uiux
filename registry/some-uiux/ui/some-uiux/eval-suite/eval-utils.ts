/** @registry part-of="eval-suite" */
import type { ReactNode } from "react";

export type EvalAssertion = "exact" | "contains" | "regex" | "json-schema" | "judge";
export type EvalStatus = "queued" | "running" | "pass" | "fail" | "flaky" | "error";
export type EvalFilter = "all" | "failing" | "regressions";

export interface EvalCase {
  id: string;
  title: string;
  input: string;
  /** The expected answer, the rubric (judge), the pattern (regex) or the schema. */
  expected: string;
  assertion: EvalAssertion;
  tags?: string[];
}

export interface EvalTarget {
  id: string;
  label: string;
  /** The model name picks the logo. */
  model?: string;
  /** e.g. the prompt version. */
  note?: string;
}

export interface EvalResult {
  caseId: string;
  targetId: string;
  status: EvalStatus;
  /** 0 to 1. */
  score?: number;
  latencyMs?: number;
  output?: string;
  /** Why it passed or failed, one line. */
  reason?: string;
  /** [start, end) in `output`: the part that broke the assertion. */
  failedRange?: [number, number];
  tokens?: { in: number; out: number };
  costUsd?: number;
  /** The last runs, newest last: true when the run passed. A flaky cell shows how many passed. */
  history?: boolean[];
}

export interface EvalSuiteProps {
  /** Suite name in the header. */
  name: ReactNode;
  cases: EvalCase[];
  targets: EvalTarget[];
  results: EvalResult[];
  /** The last run: gives the pass-rate delta and marks regressions (pass then, fail or error now). */
  previous?: EvalResult[];
  /** e.g. "12 min ago". */
  lastRun?: ReactNode;
  /** While running, missing cells read as queued and the header shows progress. Default false. */
  running?: boolean;
  /** Shows Run suite. */
  onRun?: () => void;
  /** Which targets show as columns (the model selector). Default: all. */
  shown?: string[];
  defaultShown?: string[];
  onShownChange?: (shown: string[]) => void;
  /** Default "all". */
  filter?: EvalFilter;
  defaultFilter?: EvalFilter;
  onFilterChange?: (filter: EvalFilter) => void;
  /** The open cell, keyOf(caseId, targetId). Default null. */
  selected?: string | null;
  onSelectedChange?: (key: string | null) => void;
  className?: string;
}

/** The key of one cell: a case on a target. */
export const keyOf = (caseId: string, targetId: string) => `${caseId}::${targetId}`;

export const ASSERTION_LABEL: Record<EvalAssertion, string> = {
  exact: "Exact match",
  contains: "Contains",
  regex: "Pattern",
  "json-schema": "JSON schema",
  judge: "Judge",
};

export const STATUS_LABEL: Record<EvalStatus, string> = {
  queued: "Queued",
  running: "Running",
  pass: "Passed",
  fail: "Failed",
  flaky: "Flaky",
  error: "Error",
};

/** A result that has an answer (not queued or running). */
export const isDone = (s: EvalStatus | undefined) => s === "pass" || s === "fail" || s === "flaky" || s === "error";
export const isBad = (s: EvalStatus | undefined) => s === "fail" || s === "error";

export function indexResults(list: EvalResult[] | undefined): Map<string, EvalResult> {
  return new Map((list ?? []).map((r) => [keyOf(r.caseId, r.targetId), r]));
}

/** A cell that passed last run and fails (or errors) now. */
export function isRegressed(now: EvalResult | undefined, before: EvalResult | undefined): boolean {
  return !!now && !!before && before.status === "pass" && isBad(now.status);
}

/** Pass rate in percent over the finished cells of the given targets: a pass counts 1, a flaky cell half. Null when nothing is finished. */
export function passRate(results: Map<string, EvalResult>, caseIds: string[], targetIds: string[]): number | null {
  let done = 0;
  let points = 0;
  for (const c of caseIds)
    for (const t of targetIds) {
      const r = results.get(keyOf(c, t));
      if (!r || !isDone(r.status)) continue;
      done++;
      points += r.status === "pass" ? 1 : r.status === "flaky" ? 0.5 : 0;
    }
  return done ? (points / done) * 100 : null;
}

/** 81.25 -> "81.3%", 75 -> "75%". */
export function formatRate(rate: number | null): string {
  if (rate == null) return "–";
  return `${Math.round(rate * 10) / 10}%`;
}

export function formatDelta(delta: number): string {
  const v = Math.round(Math.abs(delta) * 10) / 10;
  if (v === 0) return "no change";
  return `${delta < 0 ? "−" : "+"}${v} pts`;
}

export function formatLatency(ms: number | undefined): string {
  if (ms == null) return "";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  return s >= 10 ? `${Math.round(s)} s` : `${s.toFixed(1)} s`;
}

export const formatScore = (score: number | undefined) => (score == null ? "" : score.toFixed(2));

/** One cell as a sentence for screen readers. */
export function cellSentence(c: EvalCase, t: EvalTarget, r: EvalResult | undefined, regressed: boolean): string {
  const head = `${c.title} on ${t.label}: `;
  if (!r) return `${head}no result`;
  const parts = [STATUS_LABEL[r.status]];
  if (regressed) parts.push("regressed", "passed last run");
  if (isDone(r.status)) {
    if (r.score != null) parts.push(`score ${formatScore(r.score)}`);
    if (r.latencyMs != null) parts.push(formatLatency(r.latencyMs));
  }
  return head + parts.join(", ");
}

export type DiffPart = { text: string; changed: boolean };

/** Word diff of expected against output (longest common subsequence): the removed words of `a` and the added words of `b`. */
export function wordDiff(a: string, b: string): { removed: DiffPart[]; added: DiffPart[] } {
  const x = a.split(/(\s+)/).filter(Boolean);
  const y = b.split(/(\s+)/).filter(Boolean);
  const dp: number[][] = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const removed: DiffPart[] = [];
  const added: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      removed.push({ text: x[i], changed: false });
      added.push({ text: y[j], changed: false });
      i++;
      j++;
    } else if (j >= y.length || (i < x.length && dp[i + 1][j] >= dp[i][j + 1])) removed.push({ text: x[i++], changed: true });
    else added.push({ text: y[j++], changed: true });
  }
  return { removed, added };
}
