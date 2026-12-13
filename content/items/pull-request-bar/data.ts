import type { PullRequest, PullRequestBarData, PullRequestCheck } from "@/components/ui/some-uiux/pull-request-bar/pull-request-bar";

const REPO = "lumen-labs/billing-service";
const BASE = "https://git.example.com/lumen-labs/billing-service";

export const CHECKS_PASSING: PullRequestCheck[] = [
  { name: "lint", state: "success", detail: "38 s", url: `${BASE}/actions/runs/9120` },
  { name: "typecheck", state: "success", detail: "1 m 04 s", url: `${BASE}/actions/runs/9121` },
  { name: "unit tests (412)", state: "success", detail: "2 m 51 s", url: `${BASE}/actions/runs/9122` },
  { name: "preview deploy", state: "skipped", detail: "Only on main" },
];

export const CHECKS_FAILING: PullRequestCheck[] = [
  { name: "lint", state: "success", detail: "41 s", url: `${BASE}/actions/runs/9130` },
  { name: "typecheck", state: "success", detail: "1 m 02 s", url: `${BASE}/actions/runs/9131` },
  { name: "unit tests (412)", state: "failure", detail: "proration.test.ts: expected 4167, received 4166", url: `${BASE}/actions/runs/9132` },
  { name: "integration tests", state: "pending", detail: "Running for 3 m" },
];

const pr = (over: Partial<PullRequest>): PullRequest => ({
  number: 482,
  title: "Prorate plan changes by the day",
  url: `${BASE}/pull/482`,
  state: "open",
  mergeable: "mergeable",
  mergeState: "clean",
  additions: 214,
  deletions: 37,
  checks: CHECKS_PASSING,
  ...over,
});

const bar = (pullRequest: PullRequest | null, over: Partial<PullRequestBarData> = {}): PullRequestBarData => ({
  repository: REPO,
  branch: "agent/prorate-by-day",
  base: "main",
  branchUrl: `${BASE}/tree/agent/prorate-by-day`,
  createUrl: `${BASE}/compare/main...agent/prorate-by-day`,
  published: true,
  pullRequest,
  ...over,
});

export const STATES: Record<string, { label: string; data: PullRequestBarData }> = {
  none: { label: "No PR yet", data: bar(null) },
  unpushed: { label: "Not pushed", data: bar(null, { published: false, createUrl: undefined, branchUrl: undefined }) },
  ready: { label: "Ready", data: bar(pr({})) },
  failing: { label: "CI failing", data: bar(pr({ mergeState: "unstable", checks: CHECKS_FAILING })) },
  conflicts: { label: "Conflicts", data: bar(pr({ mergeable: "conflicting", mergeState: "dirty", additions: 1280, deletions: 964 })) },
  draft: { label: "Draft", data: bar(pr({ draft: true, mergeState: "unknown", mergeable: "unknown", checks: [] })) },
  review: { label: "Review required", data: bar(pr({ mergeState: "blocked" })) },
  merged: { label: "Merged", data: bar(pr({ state: "merged" })) },
  closed: { label: "Closed", data: bar(pr({ state: "closed", checksUnavailable: true })) },
};
