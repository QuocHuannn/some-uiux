/** @registry part-of="template-platform-landing" */
/**
 * Pure helpers for the Slipway landing (PlatformLandingTemplate). No React. The scripted deploy on a virtual clock, the
 * run's events (actors, calls, tasks and the one approval), the request logs, and the price of a month of runs.
 */
import type { DeployFix, DeployLogLine, DeployRunStatus, DeployStep } from "@/components/ui/some-uiux/deploy-run/deploy-run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";
import type { RequestLog } from "@/components/ui/some-uiux/blocks/logs/request-logs-utils";

/** The run every section follows starts here: 09:52:00 UTC on a fixed day, so the server and the browser agree. */
export const T0 = Date.UTC(2026, 11, 8, 9, 52, 0);

/* ── The deploy ── */

const PLAN = [
  { id: "checkout", name: "Check out", detail: "main, 2 prompts and 1 tool changed", s: 0.9, lines: ["Fetching origin", "HEAD is now at a41c07e"] },
  { id: "build", name: "Build the agent", detail: "node 24, 6 of 8 layers cached", s: 1.8, lines: ["Bundling tools and prompts", "Image pushed in 4.2s"] },
  { id: "evals", name: "Run evals", detail: "120 cases, 0.94 pass rate needed", s: 2.0, lines: ["Running 120 eval cases", "118 passed, 0.98 pass rate"] },
  { id: "canary", name: "Canary", detail: "5% of traffic for 10 minutes", s: 1.6, lines: ["5% of traffic on a41c07e", "Error rate flat at 0.2%"] },
  { id: "rollout", name: "Roll out", detail: "3 regions, then 100%", s: 1.4, lines: ["eu-west at 100%", "Healthy in 3 of 3 regions"] },
];
/** With a failing eval: the eval step fails here, and the agent proposes a fix. */
const FAIL = { step: "evals", s: 1.4, lines: ["Running 120 eval cases", "refund_over_limit: 9 of 12 cases refunded without asking", "113 passed, 0.91 pass rate, below 0.94"] };

export const EVAL_FIX: Omit<DeployFix, "requestedAt"> = {
  id: "guard-refunds",
  title: "Ask before refunds over the line",
  summary: "The new prompt lets refund-agent refund up to the order total on its own. Nine refund_over_limit cases paid out without a person. This puts the approval step back in guardrails.yaml.",
  patch: "   refund:\n-    over: 5000\n+    over: 500\n+    ask: support-lead",
};

export const DEPLOY_END = PLAN.reduce((n, p) => n + p.s, 0);

/** The deploy at `t` seconds of virtual time. `fixed` reruns the evals with the agent's fix applied. */
export function deployAt(t: number, failing: boolean, fixed = false): { steps: DeployStep[]; logs: DeployLogLine[]; status: DeployRunStatus; now: number } {
  const steps: DeployStep[] = [];
  const logs: DeployLogLine[] = [];
  let at = 0;
  let status: DeployRunStatus = "running";
  for (const p of PLAN) {
    const fails = failing && !fixed && p.id === FAIL.step;
    const len = fails ? FAIL.s : p.s;
    const lines = fails ? FAIL.lines : p.lines;
    if (status !== "running" || t < at) {
      steps.push({ id: p.id, name: p.name, detail: p.detail, status: "pending" });
      continue;
    }
    const doneAt = at + len;
    const finished = t >= doneAt;
    steps.push({ id: p.id, name: p.name, detail: p.detail, status: finished ? (fails ? "failed" : "done") : "running", startedAt: T0 + at * 1000, endedAt: finished ? T0 + doneAt * 1000 : undefined });
    lines.forEach((text, i) => {
      const s = at + ((i + 1) * len) / (lines.length + 1);
      if (t >= s) logs.push({ at: T0 + s * 1000, text, step: p.id, level: fails && i === 1 ? "error" : "info" });
    });
    if (finished && fails) status = "failed";
    at = doneAt;
  }
  if (status === "running" && t >= at) status = "done";
  return { steps, logs, status, now: T0 + Math.min(t, at) * 1000 };
}

/** "4.1s", "1m 07s". */
export function duration(s: number): string {
  if (s < 60) return `${s.toFixed(1)}s`;
  return `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`;
}

/* ── The run: who is in it, the calls and the one approval ── */

export const PERSON = { id: "dana", name: "Dana Reyes", initials: "DR", role: "Support lead", shift: "on shift until 18:00" };

export const ACTORS: Actor[] = [
  { id: PERSON.id, type: "human", label: "Dana" },
  { id: "ops-lead", type: "agent", label: "ops-lead", model: "Atlas 5", root: true, state: "busy", activity: "Write the shift summary", spend: 0.41 },
  { id: "refund-agent", type: "agent", label: "refund-agent", model: "Atlas 5", state: "blocked", activity: "Waiting on Dana", spend: 0.09 },
  { id: "triage-agent", type: "agent", label: "triage-agent", model: "Atlas 5", state: "busy", activity: "Sort 214 new tickets by urgency", spend: 0.33 },
  { id: "invoice-agent", type: "agent", label: "invoice-agent", model: "Atlas 5", state: "idle", activity: "Matched 38 supplier invoices", spend: 0.21 },
  { id: "orders", type: "tool", label: "orders" },
  { id: "policy", type: "tool", label: "policy" },
  { id: "refund", type: "tool", label: "refund" },
  { id: "tickets", type: "tool", label: "tickets" },
  { id: "ledger", type: "tool", label: "ledger" },
];

export const APPROVAL_ID = "refund-88213";

/**
 * The run 40 seconds after `base`: refund-agent's calls, the board's tasks and the refund waiting on Dana. The page passes
 * the browser's clock minus 40s after mount, so the board's timers read true.
 */
export function runEvents(base: number): AgentEvent[] {
  const at = (s: number) => base + s * 1000;
  return [
    { type: "reset" },
    ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
    ...(
      [
        [PERSON.id, "ops-lead"],
        ["ops-lead", "refund-agent"],
        ["ops-lead", "triage-agent"],
        ["ops-lead", "invoice-agent"],
        ["refund-agent", "orders"],
        ["refund-agent", "policy"],
        ["refund-agent", "refund"],
        ["refund-agent", PERSON.id],
        ["triage-agent", "tickets"],
        ["invoice-agent", "ledger"],
      ] as const
    ).map(([from, to]): AgentEvent => ({ type: "link", from, to })),
    { type: "task.start", id: "t-plan", actor: "ops-lead", title: "Plan the morning queue", at: at(-240) },
    { type: "task.end", id: "t-plan", at: at(0), summary: "Three agents on the queue; refunds over $500 go to Dana", handoffTo: "refund-agent" },
    { type: "task.start", id: "t-invoices", actor: "invoice-agent", title: "Match 38 supplier invoices to orders", at: at(-540) },
    { type: "task.end", id: "t-invoices", at: at(0), summary: "38 of 38 matched; 2 flagged for a second look" },
    { type: "task.start", id: "t-triage", actor: "triage-agent", title: "Sort 214 new tickets by urgency", at: at(-1170) },
    { type: "span.start", id: "s-tk1", from: "triage-agent", to: "tickets", summary: "tickets: list new", at: at(2) },
    { type: "span.end", id: "s-tk1", at: at(2.6) },
    { type: "span.start", id: "s-tk2", from: "triage-agent", to: "tickets", summary: "tickets: tag 40 urgent", at: at(4) },
    { type: "span.end", id: "s-tk2", at: at(9.5) },
    { type: "span.start", id: "s-tk3", from: "triage-agent", to: "tickets", summary: "tickets: tag 61 routine", at: at(11) },
    { type: "span.end", id: "s-tk3", at: at(24) },
    { type: "span.start", id: "s-lg1", from: "invoice-agent", to: "ledger", summary: "ledger: read 38 invoices", at: at(-30) },
    { type: "span.end", id: "s-lg1", at: at(-28.8) },
    { type: "span.start", id: "s-lg2", from: "invoice-agent", to: "ledger", summary: "ledger: match to orders", at: at(-28) },
    { type: "span.end", id: "s-lg2", at: at(-6) },
    { type: "task.start", id: "t-summary", actor: "ops-lead", title: "Write the shift summary", at: at(36) },
    { type: "task.start", id: "t-refund", actor: "refund-agent", title: "Refund order 88213, parcel arrived crushed", at: at(0) },
    { type: "span.start", id: "s-orders", from: "refund-agent", to: "orders", summary: "orders: read", input: { order: 88213 }, at: at(0) },
    { type: "span.end", id: "s-orders", at: at(0.42), output: { status: "delivered", note: "crushed" } },
    { type: "span.start", id: "s-policy", from: "refund-agent", to: "policy", summary: "policy: over the line", input: { amount: 640 }, at: at(0.5) },
    { type: "span.end", id: "s-policy", at: at(0.76), output: { rule: "refund over $500", outcome: "ask" } },
    { type: "span.start", id: "s-ask", from: "refund-agent", to: PERSON.id, summary: `asks ${PERSON.name.split(" ")[0]}`, at: at(0.9) },
    { type: "approval.request", id: APPROVAL_ID, actor: "refund-agent", title: "Refund $640 to order 88213", detail: "refund({ order: 88213, amount: 640.00 })\nOver the $500 line, so it asks.", task: "t-refund", at: at(9) },
  ];
}

/** What the run emits once Dana decides: the ask closes, and an approved refund goes through. */
export function decisionEvents(decision: "approved" | "denied", base: number): AgentEvent[] {
  const at = (s: number) => base + s * 1000;
  const close: AgentEvent[] = [
    { type: "approval.resolve", id: APPROVAL_ID, decision, at: at(38.9) },
    { type: "span.end", id: "s-ask", at: at(38.9), outcome: decision === "approved" ? "success" : "failure", error: decision === "denied" ? "Dana denied the refund" : undefined },
  ];
  if (decision === "denied")
    return [...close, { type: "task.end", id: "t-refund", at: at(39), outcome: "failure", summary: "Denied: no refund sent" }, { type: "actor", actor: { id: "refund-agent", state: "idle", activity: "Refund denied" } as Actor }];
  return [
    ...close,
    { type: "span.start", id: "s-refund", from: "refund-agent", to: "refund", summary: "$640 refunded to order 88213", input: { order: 88213, amount: 640 }, at: at(38.9) },
    { type: "span.end", id: "s-refund", at: at(39.54), output: { refunded: 640 } },
    { type: "task.end", id: "t-refund", at: at(39.6), summary: "$640 refunded to order 88213" },
    { type: "actor", actor: { id: "refund-agent", state: "idle", activity: "$640 refunded to order 88213" } as Actor },
  ];
}

/* ── Request logs ── */

/** The API paths each agent's tools call, by tool. */
export const LOG_PATHS: Record<string, Record<string, string>> = {
  "refund-agent": { orders: "/v1/orders/88213", policy: "/v1/policy/refunds", refund: "/v1/refunds" },
  "triage-agent": { tickets: "/v1/tickets", tags: "/v1/tickets/tags" },
  "invoice-agent": { ledger: "/v1/ledger/invoices", match: "/v1/ledger/match" },
};

/** An agent's last hour of requests, newest first. refund-agent's newest three are run_4127's. Deterministic. */
export function requestLogs(agent: string): RequestLog[] {
  const paths = Object.values(LOG_PATHS[agent] ?? {});
  const seed = agent.length;
  const logs: RequestLog[] = [];
  for (let i = 0; i < 46; i++) {
    const path = paths[(i + seed) % paths.length]!;
    const at = T0 - 3 * 60_000 - i * 69_000 + (i % 4) * 7000;
    const post = /refunds$|match$|tags$/.test(path);
    const status = (i + seed) % 13 === 4 ? 429 : post && i % 5 === 1 ? 201 : 200;
    const latency = i === 11 ? 1800 : 60 + (((i + seed) * 37) % 230);
    logs.push({ id: `${agent}-${i}`, at, method: post ? "POST" : "GET", path, status, latencyMs: latency, release: i < 30 ? "v14" : "v13" });
  }
  if (agent === "refund-agent")
    logs.push(
      { id: "run-orders", at: T0, method: "GET", path: paths[0]!, status: 200, latencyMs: 420, release: "v14" },
      { id: "run-policy", at: T0 + 500, method: "GET", path: paths[1]!, status: 200, latencyMs: 260, release: "v14" },
      { id: "run-refund", at: T0 + 38_900, method: "POST", path: paths[2]!, status: 201, latencyMs: 640, release: "v14" },
    );
  return logs.sort((a, b) => b.at - a.at);
}

/* ── Pricing ── */

export const FREE_RUNS = 10_000;
/** Dollars per thousand runs past the free ones. */
export const PER_THOUSAND = 0.8;
/** Model tokens billed at cost, per run, on average. */
export const TOKENS_PER_RUN = 0.09039;

export interface Addon {
  id: string;
  label: string;
  monthly: number;
}

export function monthFor(runs: number, addons: readonly Addon[], on: readonly string[]): { lines: { label: string; amount: number }[]; total: number; tokens: number } {
  const paid = Math.max(0, runs - FREE_RUNS);
  const lines = [
    { label: `First ${FREE_RUNS.toLocaleString("en-US")} runs`, amount: 0 },
    { label: `${compact(paid)} runs at $${PER_THOUSAND.toFixed(2)} per 1k`, amount: (paid / 1000) * PER_THOUSAND },
    ...addons.filter((a) => on.includes(a.id)).map((a) => ({ label: a.label, amount: a.monthly })),
  ];
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0), tokens: runs * TOKENS_PER_RUN };
}

/** 10000 → "10k", 1200000 → "1.2M". */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}k`;
  return String(n);
}

/** Runs a day a daily cap allows at the run's average cost. */
export function runsPerDay(capUsd: number, perRun: number): number {
  return Math.floor(capUsd / perRun);
}

export function usd(n: number, digits = 2): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
