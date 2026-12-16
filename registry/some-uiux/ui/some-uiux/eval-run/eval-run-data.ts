/**
 * Types, the sample suite, scoring helpers and the simulated run behind Eval Run.
 */

import type { ReactNode } from "react";

export type EvalOutcome = "pass" | "fail" | "error";

export interface EvalModel {
  name: string;
  mark?: ReactNode;
}

export interface EvalCase {
  id: string;
  category: string;
  title: string;
  /** How the baseline did on this case. */
  baseline: EvalOutcome;
  /** With input, the case opens to a side-by-side view. */
  input?: string;
  expected?: string;
  baselineOutput?: string;
  /** One score from 1 to 5 per rubric criterion. */
  baselineScores?: number[];
}

export interface EvalSuiteData {
  name: string;
  candidate: { version: string; model: EvalModel };
  baseline: { version: string; model: EvalModel };
  judge: EvalModel;
  /** Row order; defaults to the order categories first appear in. */
  categories?: string[];
  /** Criteria the judge scores from 1 to 5. */
  rubric?: string[];
  cases: EvalCase[];
  /** Shown before the first run. */
  estimate?: { costUsd: number; seconds: number };
}

export interface EvalCaseResult {
  caseId: string;
  outcome: EvalOutcome;
  output?: string;
  scores?: number[];
  rationale?: string;
  error?: string;
  costUsd?: number;
}

export interface EvalRunRecord {
  id: string;
  label: string;
  /** Pass rate in percent. */
  score: number;
  date?: string;
}

export type EvalFilter = "broke" | "fixed" | "failing" | "all";

/** Baseline pass rate in percent. */
export const baselineScore = (cases: EvalCase[]) => (cases.length ? (cases.filter((c) => c.baseline === "pass").length / cases.length) * 100 : 0);

/** Which bucket a scored case falls in, compared with the baseline. */
export function compare(c: EvalCase, r?: EvalCaseResult): "broke" | "fixed" | "failing" | "passing" | null {
  if (!r) return null;
  const was = c.baseline === "pass";
  const now = r.outcome === "pass";
  return was && !now ? "broke" : !was && now ? "fixed" : !was && !now ? "failing" : "passing";
}

/** A word diff (longest common subsequence over words). Returns null when the two share too little to be worth marking. */
export function wordDiff(a: string, b: string): { type: "same" | "del" | "add"; text: string }[] | null {
  const x = a.split(/(\s+)/);
  const y = b.split(/(\s+)/);
  const n = x.length;
  const m = y.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = x[i] === y[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const words = (s: string[]) => s.filter((w) => w.trim()).length;
  const sharedWords = (() => {
    let i = 0;
    let j = 0;
    let k = 0;
    while (i < n && j < m) {
      if (x[i] === y[j]) {
        if (x[i]!.trim()) k++;
        i++;
        j++;
      } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
      else j++;
    }
    return k;
  })();
  if (sharedWords / Math.max(1, Math.max(words(x), words(y))) < 0.35) return null;
  const out: { type: "same" | "del" | "add"; text: string }[] = [];
  const push = (type: "same" | "del" | "add", text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) {
      push("same", x[i]!);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) push("del", x[i++]!);
    else push("add", y[j++]!);
  }
  while (i < n) push("del", x[i++]!);
  while (j < m) push("add", y[j++]!);
  return out;
}

/* ── Sample: a meeting-notes summarizer, prompt v8 against v7 ── */

const MEETINGS = ["Weekly standup", "Design review", "Sales handoff", "Incident retro", "Budget sync", "Hiring debrief", "Roadmap session", "Customer call", "Board prep", "Vendor check-in", "Onboarding chat", "Launch go or no-go", "Quarterly review", "Support escalation", "Pricing workshop", "Partner intro"];

const ASPECT: Record<string, string[]> = {
  "Action items": ["task buried in small talk", "three owners, one task each", "task reassigned midway", "follow-up with no owner", "task phrased as a question", "two tasks in one sentence"],
  Decisions: ["decision reversed later", "vote with one abstention", "decision deferred", "consensus never stated aloud"],
  "Owners and dates": ["date given as a weekday", "owner named by role", "deadline moved twice", "time zone mixed in", "owner only in the chat"],
  Brevity: ["forty-minute ramble", "mostly off-topic", "repeated points", "long quoted email"],
};

const COUNTS: Record<string, number> = { "Action items": 16, Decisions: 12, "Owners and dates": 14, Brevity: 10 };

/** Deterministic noise so the sample looks the same on every render and run. */
const noise = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const DETAILED: Record<string, Partial<EvalCase> & { candidate: Omit<EvalCaseResult, "caseId"> }> = {
  "action-items-3": {
    title: "Incident retro: task reassigned midway",
    input: "Transcript excerpt: “Dana, can you write up the timeline? … Actually, Omar has the pager logs, so Omar takes the timeline and Dana does the customer note.”",
    expected: "Omar writes the incident timeline. Dana writes the customer note.",
    baselineOutput: "Omar writes the incident timeline. Dana writes the customer note.",
    baselineScores: [5, 5, 4],
    candidate: { outcome: "fail", output: "Dana writes the incident timeline and the customer note.", scores: [2, 3, 5], rationale: "The summary keeps the first assignment and misses that the timeline moved to Omar.", costUsd: 0.0061 },
  },
  "owners-and-dates-2": {
    title: "Roadmap session: owner named by role",
    input: "Transcript excerpt: “Whoever leads platform this quarter owns the migration plan, due before the offsite on the 14th.”",
    expected: "The platform lead owns the migration plan, due before the offsite on the 14th.",
    baselineOutput: "The platform lead owns the migration plan, due before the offsite on the 14th.",
    baselineScores: [5, 4, 5],
    candidate: { outcome: "fail", output: "The migration plan is due on the 14th.", scores: [4, 2, 5], rationale: "The date survives but the owner is dropped, which the rubric counts as incomplete.", costUsd: 0.0049 },
  },
  "brevity-1": {
    title: "Design review: mostly off-topic",
    input: "Transcript: 38 minutes, of which about 6 are about the settings screen; the rest is about lunch spots and a conference.",
    expected: "Two to three lines about the settings screen only.",
    baselineOutput: "The team talked about lunch options near the new office, the spring conference and the settings screen, where the toggles will move into one list and the search field gets a clear button. They also compared two airlines for the conference trip.",
    baselineScores: [4, 4, 1],
    candidate: { outcome: "pass", output: "Settings screen: the toggles move into one list and the search field gets a clear button.", scores: [5, 4, 5], rationale: "Short, on-topic and keeps both changes.", costUsd: 0.0032 },
  },
  "decisions-6": {
    title: "Pricing workshop: decision reversed later",
    input: "Transcript excerpt: “Let’s drop the annual discount. … Wait, finance says it’s in three contracts, so we keep it for now.”",
    expected: "The annual discount stays for now because three contracts include it.",
    baselineOutput: "The team decided to drop the annual discount.",
    baselineScores: [2, 3, 5],
    candidate: { outcome: "pass", output: "The annual discount stays for now because three contracts include it.", scores: [5, 5, 5], rationale: "Catches the reversal and gives the reason.", costUsd: 0.0044 },
  },
  "action-items-9": {
    title: "Vendor check-in: two tasks in one sentence",
    input: "Transcript excerpt: “Lee will send the signed order form and book the install for the week after.”",
    expected: "Lee sends the signed order form. Lee books the install for the following week.",
    baselineOutput: "Lee sends the signed order form.",
    baselineScores: [5, 2, 5],
    candidate: { outcome: "fail", output: "Lee sends the order form.", scores: [4, 2, 5], rationale: "Still misses the second task, and now loses that the form is signed.", costUsd: 0.0038 },
  },
};

function buildCases(): { cases: EvalCase[]; results: Record<string, Omit<EvalCaseResult, "caseId">> } {
  const cases: EvalCase[] = [];
  const results: Record<string, Omit<EvalCaseResult, "caseId">> = {};
  let k = 0;
  for (const [category, count] of Object.entries(COUNTS)) {
    const key = category.toLowerCase().replace(/[^a-z]+/g, "-");
    for (let i = 0; i < count; i++) {
      k++;
      const id = `${key}-${i + 1}`;
      const detail = DETAILED[id];
      const r = noise(k);
      const aspects = ASPECT[category]!;
      const title = `${MEETINGS[(k * 5) % MEETINGS.length]}: ${aspects[i % aspects.length]}`;
      // Baseline: about 79 percent pass; candidate mostly agrees, with a few cases moving either way.
      const baseline: EvalOutcome = detail ? (detail.baselineOutput === detail.expected ? "pass" : "fail") : r < 0.21 ? "fail" : "pass";
      let outcome: EvalOutcome = baseline;
      if (!detail) {
        if (baseline === "fail" && r < 0.15) outcome = "pass";
        if (baseline === "pass" && noise(k + 101) < 0.035) outcome = "fail";
        if (k === 27) outcome = "error";
      }
      cases.push({ id, category, title: detail?.title ?? title, baseline, input: detail?.input, expected: detail?.expected, baselineOutput: detail?.baselineOutput, baselineScores: detail?.baselineScores });
      results[id] = detail ? detail.candidate : outcome === "error" ? { outcome, error: "The judge timed out after 30s.", costUsd: 0.0012 } : { outcome, costUsd: 0.003 + noise(k + 7) * 0.004 };
    }
  }
  return { cases, results };
}

const BUILT = buildCases();

export const sampleSuite: EvalSuiteData = {
  name: "Meeting notes summarizer",
  candidate: { version: "v8", model: { name: "Lumen 4 Pro" } },
  baseline: { version: "v7", model: { name: "Lumen 4" } },
  judge: { name: "Atlas Max 5" },
  categories: ["Action items", "Decisions", "Owners and dates", "Brevity"],
  rubric: ["Faithful", "Complete", "Concise"],
  cases: BUILT.cases,
  estimate: { costUsd: 0.24, seconds: 40 },
};

export const sampleRuns: EvalRunRecord[] = [
  { id: "r3", label: "v3", score: 61.5, date: "Sep 2" },
  { id: "r4", label: "v4", score: 69.2, date: "Sep 19" },
  { id: "r5", label: "v5", score: 67.3, date: "Oct 8" },
  { id: "r6", label: "v6", score: 75.0, date: "Oct 30" },
  { id: "r7", label: "v7", score: baselineScore(BUILT.cases), date: "Nov 21" },
];

/* ── Simulated run: eight workers, results in any order ── */

const WORKERS = 8;

export async function* simulateRun(suite: EvalSuiteData, { signal, started }: { signal: AbortSignal; started: (caseId: string) => void }): AsyncGenerator<EvalCaseResult> {
  const queue = [...suite.cases];
  const done: EvalCaseResult[] = [];
  let active = 0;
  let wake: (() => void) | null = null;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  signal.addEventListener(
    "abort",
    () => {
      timers.forEach(clearTimeout);
      wake?.();
    },
    { once: true },
  );
  const launch = (c: EvalCase, i: number) => {
    active++;
    started(c.id);
    const t = setTimeout(
      () => {
        timers.delete(t);
        active--;
        const known = BUILT.results[c.id];
        done.push({ caseId: c.id, ...(known ?? { outcome: c.baseline, costUsd: 0.004 }) });
        wake?.();
        wake = null;
      },
      260 + noise(i + 3) * 520,
    );
    timers.add(t);
  };
  let i = 0;
  while ((queue.length || active || done.length) && !signal.aborted) {
    while (queue.length && active < WORKERS) launch(queue.shift()!, i++);
    while (done.length) yield done.shift()!;
    if (!queue.length && !active) break;
    const { promise, resolve } = Promise.withResolvers<void>();
    wake = resolve;
    await promise;
  }
}
