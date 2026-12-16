/** @registry part-of="release-readiness" */
/* Types, gate maths and the sample rollout for ReleaseReadiness. Pure: no React, no clock. */

export type AutoStatus = "queued" | "running" | "passed" | "failed";

interface CheckBase {
  id: string;
  title: string;
  /** One line under the title: what was measured, or what the sign-off covers. */
  detail?: string;
  /** Counts toward the gate. Default true; an optional check is shown but never blocks. */
  required?: boolean;
}

/** A check a machine runs (evals, budgets, scans). Failed ones offer Run again. */
export interface AutoCheck extends CheckBase {
  kind: "auto";
  status: AutoStatus;
  /** 0 to 1 while running, for the row's thin progress line. */
  progress?: number;
}

/** A sign-off a person ticks. */
export interface SignOffCheck extends CheckBase {
  kind: "sign-off";
  done: boolean;
  owner?: { name: string; avatar?: string };
}

export type ReadinessCheck = AutoCheck | SignOffCheck;

/** What onRunCheck resolves with: the new detail line, or nothing to keep the old one. */
export interface CheckResult {
  detail?: string;
}

export const isCleared = (c: ReadinessCheck) => (c.kind === "auto" ? c.status === "passed" : c.done);
export const isRequired = (c: ReadinessCheck) => c.required !== false;

/** The required checks still in the way, in list order. */
export function blockers(checks: readonly ReadinessCheck[]): ReadinessCheck[] {
  return checks.filter((c) => isRequired(c) && !isCleared(c));
}

/** "Clear 2 checks first: cost per summary and support macros." */
export function blockerSentence(list: readonly ReadinessCheck[]): string {
  if (list.length === 0) return "";
  const names = list.map((c) => c.title.charAt(0).toLowerCase() + c.title.slice(1));
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `Clear ${list.length === 1 ? "1 check" : `${list.length} checks`} first: ${joined}.`;
}

/** "5%", "Everyone" for 100. */
export const stageLabel = (p: number) => (p >= 100 ? "everyone" : `${p}%`);

/* ── Sample: a meeting-notes app rolling out a new summary model ── */

export const SAMPLE_CHECKS: ReadinessCheck[] = [
  { id: "evals", kind: "auto", title: "Eval suite on the new prompt", detail: "Scoring 240 recorded meetings", status: "running", progress: 0.18 },
  { id: "latency", kind: "auto", title: "Latency at p95", detail: "1.8 s against a 2.5 s budget", status: "passed" },
  { id: "cost", kind: "auto", title: "Cost per summary", detail: "$0.021 against a $0.018 budget", status: "failed" },
  { id: "safety", kind: "sign-off", title: "Safety review", detail: "Redaction of names and numbers checked", done: true, owner: { name: "Priya Raman" } },
  { id: "macros", kind: "sign-off", title: "Support replies updated", detail: "Saved replies mention the new summary layout", done: false, owner: { name: "Diego Alvarez" } },
  { id: "notes", kind: "sign-off", title: "Changelog entry", detail: "Short note for the in-app what's new", done: false, required: false, owner: { name: "Hana Sato" } },
];

/** The results the simulated runs land on, per check id. */
export const SAMPLE_RESULTS: Record<string, string> = {
  evals: "231 of 240 meetings pass, up from 222",
  cost: "$0.017 against a $0.018 budget, with caching on",
  latency: "1.7 s against a 2.5 s budget",
};
