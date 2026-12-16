"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { StatusDot, type StatusDotState } from "@/components/ui/some-uiux/status-dot";
import { STAR_REPO, STAR_REPO_URL } from "@/lib/auth/config";
import { formatDay, LoadingBlocks, Nothing, Panel, Stat, whole } from "./shared";
import { formatDate, numberFmt } from "./types";

const API = `https://api.github.com/repos/${STAR_REPO}`;
const STARS_URL = `https://raw.githubusercontent.com/${STAR_REPO}/stats/stars.json`;

interface GhLabel {
  id: number;
  name: string;
}
interface GhIssue {
  id: number;
  number: number;
  title: string;
  html_url: string;
  labels: GhLabel[];
  user: { login: string } | null;
  created_at: string;
  draft?: boolean;
  pull_request?: unknown;
}
interface GhRepo {
  stargazers_count: number;
  forks_count: number;
  subscribers_count: number;
  open_issues_count: number;
  pushed_at: string;
}
interface GhRelease {
  tag_name: string;
  name: string | null;
  html_url: string;
  published_at: string;
}
interface GhRun {
  id: number;
  name: string;
  workflow_id: number;
  status: string;
  conclusion: string | null;
  html_url: string;
  head_branch: string;
  event: string;
  created_at: string;
}
interface GhWorkflow {
  id: number;
  state: string;
}

/** GitHub's anonymous hourly limit is spent. `reset` is when it refills. */
class RateLimited extends Error {
  constructor(readonly reset: Date | null) {
    super("GitHub rate limit reached");
  }
}

// One answer per address for the whole visit: tab switches and remounts reuse it; Refresh clears it.
const cache = new Map<string, Promise<unknown>>();

/** GET a GitHub URL as JSON. 404 resolves to null (no release yet, no stats branch). */
function gh<T>(url: string): Promise<T | null> {
  let hit = cache.get(url) as Promise<T | null> | undefined;
  if (!hit) {
    hit = fetch(url, { headers: url.startsWith(API) ? { Accept: "application/vnd.github+json" } : undefined }).then(async (res) => {
      if (res.status === 404) return null;
      if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
        const reset = Number(res.headers.get("x-ratelimit-reset"));
        throw new RateLimited(reset ? new Date(reset * 1000) : null);
      }
      if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
      return (await res.json()) as T;
    });
    hit.catch(() => cache.delete(url));
    cache.set(url, hit);
  }
  return hit;
}

type Part<T> = { ok: true; value: T } | { ok: false; error: unknown };
interface RepoData {
  repo: Part<GhRepo | null>;
  issues: Part<GhIssue[] | null>;
  pulls: Part<GhIssue[] | null>;
  release: Part<GhRelease | null>;
  runs: Part<{ workflow_runs: GhRun[] } | null>;
  workflows: Part<{ workflows: GhWorkflow[] } | null>;
  stars: Part<Record<string, number> | null>;
}

const settle = <T,>(p: Promise<T>): Promise<Part<T>> => p.then((value) => ({ ok: true as const, value }), (error: unknown) => ({ ok: false as const, error }));

function loadRepo(): Promise<RepoData> {
  return Promise.all([
    settle(gh<GhRepo>(API)),
    settle(gh<GhIssue[]>(`${API}/issues?state=open&per_page=50`)),
    settle(gh<GhIssue[]>(`${API}/pulls?state=open&per_page=100`)),
    settle(gh<GhRelease>(`${API}/releases/latest`)),
    settle(gh<{ workflow_runs: GhRun[] }>(`${API}/actions/runs?per_page=60`)),
    settle(gh<{ workflows: GhWorkflow[] }>(`${API}/actions/workflows?per_page=100`)),
    settle(gh<Record<string, number>>(STARS_URL)),
  ]).then(([repo, issues, pulls, release, runs, workflows, stars]) => ({ repo, issues, pulls, release, runs, workflows, stars }));
}

const resetFmt = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" });

function failure(error: unknown): string {
  if (error instanceof RateLimited) return `GitHub's limit for anonymous requests from this network is used up for now${error.reset ? `; it resets at ${resetFmt.format(error.reset)}` : ""}. Try again later.`;
  return (error as Error).message || "GitHub could not be reached.";
}

function runState(r: GhRun): { state: StatusDotState; label: string } {
  if (r.status !== "completed") return { state: "busy", label: r.status === "queued" || r.status === "waiting" ? "Queued" : "Running" };
  if (r.conclusion === "success") return { state: "finished", label: "Passed" };
  if (r.conclusion === "failure" || r.conclusion === "timed_out" || r.conclusion === "startup_failure") return { state: "failed", label: "Failed" };
  return { state: "idle", label: r.conclusion === "cancelled" ? "Cancelled" : r.conclusion === "skipped" ? "Skipped" : "Finished" };
}

function IssueList({ items, empty, what }: { items: GhIssue[]; empty: string; what: string }) {
  if (items.length === 0) return <Nothing>{empty}</Nothing>;
  return (
    <ul className="flex flex-col divide-y text-[13px]" aria-label={what}>
      {items.slice(0, 15).map((i) => (
        <li key={i.id} className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0">
          <a href={i.html_url} target="_blank" rel="noreferrer" className="font-medium break-words hover:underline">
            <span className="text-muted-foreground tabular-nums">#{i.number}</span> {i.title}
            <span className="sr-only"> (opens GitHub)</span>
          </a>
          <span className="flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
            {i.draft && <Badge size="sm">Draft</Badge>}
            {i.labels.map((l) => (
              <Badge key={l.id} size="sm" tone="info">
                {l.name}
              </Badge>
            ))}
            <span>
              {i.user ? `${i.user.login} · ` : ""}opened {formatDate(i.created_at)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function PartError({ part, children }: { part: Part<unknown>; children: (value: never) => ReactNode }) {
  if (!part.ok) return <p className="py-6 text-center text-[13px] text-muted-foreground">{failure(part.error)}</p>;
  return children(part.value as never);
}

/** The public repository at a glance, read from GitHub in the browser: counts, stars over time, open work, CI, the latest release. */
export function AdminRepo() {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ version: number; data: RepoData } | null>(null);

  useEffect(() => {
    let live = true;
    void loadRepo().then((data) => live && setState({ version, data }));
    return () => {
      live = false;
    };
  }, [version]);

  const refresh = () => {
    cache.clear();
    setVersion((v) => v + 1);
  };
  const loading = !state || state.version !== version;
  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[15px] font-medium">
        <a href={STAR_REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:underline">
          {STAR_REPO}
          <ExternalLink aria-hidden="true" className="size-3.5 text-muted-foreground" />
          <span className="sr-only">(opens GitHub)</span>
        </a>
      </h2>
      <Button size="sm" variant="secondary" icon={<RefreshCw aria-hidden="true" />} loading={loading && state !== null} onClick={refresh}>
        Refresh
      </Button>
    </div>
  );

  if (!state)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadingBlocks label="Loading the repository" cards={5} />
      </div>
    );

  const d = state.data;
  if (!d.repo.ok || !d.repo.value)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <Alert tone={d.repo.ok ? "warning" : "danger"} title="Couldn't read the repository" action={{ label: "Retry", onClick: refresh }}>
          {d.repo.ok ? `GitHub has no public repository ${STAR_REPO}.` : failure(d.repo.error)}
        </Alert>
      </div>
    );

  const repo = d.repo.value;
  const pulls = d.pulls.ok ? (d.pulls.value ?? []) : null;
  const issues = d.issues.ok ? (d.issues.value ?? []).filter((i) => !i.pull_request) : null;
  // open_issues_count counts pull requests too.
  const openIssues = pulls ? repo.open_issues_count - pulls.length : repo.open_issues_count;
  const starRows = d.stars.ok && d.stars.value ? Object.entries(d.stars.value).sort(([a], [b]) => a.localeCompare(b)).map(([day, stars]) => ({ day, stars })) : [];
  const latestRuns: GhRun[] = [];
  if (d.runs.ok && d.runs.value) {
    // Runs outlive their workflow: a deleted or disabled workflow keeps its last run, so keep only active ones.
    // Without the workflow list (rate limit, error) every workflow shows.
    const active = d.workflows.ok && d.workflows.value ? new Set(d.workflows.value.workflows.filter((w) => w.state === "active").map((w) => w.id)) : null;
    const seen = new Set<number>();
    for (const r of d.runs.value.workflow_runs) {
      if (seen.has(r.workflow_id) || (active && !active.has(r.workflow_id))) continue;
      seen.add(r.workflow_id);
      latestRuns.push(r);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {header}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Stars" value={numberFmt.format(repo.stargazers_count)} />
        <Stat label="Forks" value={numberFmt.format(repo.forks_count)} />
        <Stat label="Watchers" value={numberFmt.format(repo.subscribers_count)} />
        <Stat label="Open issues" value={numberFmt.format(Math.max(0, openIssues))} />
        <Stat label="Open pull requests" value={pulls ? numberFmt.format(pulls.length) : "–"} note={`last push ${formatDate(repo.pushed_at)}`} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Stars over time">
          <PartError part={d.stars}>
            {() =>
              starRows.length < 2 ? (
                <Nothing>
                  {starRows.length === 0
                    ? "No star history yet: the stats branch has no stars.json."
                    : `One day recorded so far (${starRows[0].stars} on ${formatDay(starRows[0].day)}). The star chart workflow adds a point every day.`}
                </Nothing>
              ) : (
                <Chart type="line" data={starRows} x="day" series={[{ key: "stars", label: "Stars" }]} label="Stars over time" height={220} legend={false} curve="linear" formatX={formatDay} format={whole} />
              )
            }
          </PartError>
        </Panel>
        <div className="flex min-w-0 flex-col gap-3">
          <Panel title="Latest release">
            <PartError part={d.release}>
              {(release: GhRelease | null) =>
                release ? (
                  <p className="text-[13px]">
                    <a href={release.html_url} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                      {release.name || release.tag_name}
                      <span className="sr-only"> (opens GitHub)</span>
                    </a>
                    <span className="text-muted-foreground">
                      {" "}
                      · {release.tag_name} · {formatDate(release.published_at)}
                    </span>
                  </p>
                ) : (
                  <Nothing>No release published yet.</Nothing>
                )
              }
            </PartError>
          </Panel>
          <Panel title="Workflows">
            <PartError part={d.runs}>
              {() =>
                latestRuns.length === 0 ? (
                  <Nothing>No workflow runs yet.</Nothing>
                ) : (
                  <ul className="flex flex-col gap-2 text-[13px]">
                    {latestRuns.map((r) => {
                      const s = runState(r);
                      return (
                        <li key={r.id} className="flex items-center gap-2.5">
                          <StatusDot state={s.state} label={false} pulse={false} />
                          <a href={r.html_url} target="_blank" rel="noreferrer" className="relative min-w-0 flex-1 truncate font-medium hover:underline">
                            {r.name}
                            <span className="sr-only"> (opens GitHub)</span>
                          </a>
                          <span className="shrink-0 text-[12px] text-muted-foreground">
                            {s.label} · {formatDate(r.created_at)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )
              }
            </PartError>
          </Panel>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Open issues">
          <PartError part={d.issues}>{() => <IssueList items={issues ?? []} empty="No open issues." what="Open issues" />}</PartError>
        </Panel>
        <Panel title="Open pull requests">
          <PartError part={d.pulls}>{() => <IssueList items={pulls ?? []} empty="No open pull requests." what="Open pull requests" />}</PartError>
        </Panel>
      </div>
    </div>
  );
}
