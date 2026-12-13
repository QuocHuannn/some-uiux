"use client";
/** @registry name="pull-request-bar" type="ui" title="Pull Request Bar" description="A one-line bar for the branch an agent works on: the pull request and its state (open, draft, merged, closed), whether it can merge, +/- counts, CI checks in a popover, Create PR before there is one, refresh, and an error line." */
// Adapted from cline/cline (Apache-2.0, © Cline Bot Inc.) sdk/packages/ui/components/agent-pull-request-bar.tsx @e75f316. Modified by some-uiux.

import { useId, type ReactNode } from "react";
import { Popover } from "@/components/ui/some-uiux/popover";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type CheckState = "pending" | "success" | "failure" | "skipped";

export interface PullRequestCheck {
  name: string;
  state: CheckState;
  url?: string;
  /** e.g. "1 m 12 s" or "Expected: 4167, received: 4166". */
  detail?: string;
}

export type MergeState = "clean" | "blocked" | "behind" | "unstable" | "dirty" | "unknown";

export interface PullRequest {
  number: number;
  title: string;
  url: string;
  state: "open" | "closed" | "merged";
  draft?: boolean;
  /** Whether git can merge it: "conflicting" wins over everything but merged and closed. */
  mergeable?: "mergeable" | "conflicting" | "unknown";
  /** What the host says about merging: required reviews (blocked), behind its base, failing checks (unstable). */
  mergeState?: MergeState;
  additions?: number;
  deletions?: number;
  checks?: PullRequestCheck[];
  /** The checks could not be loaded. */
  checksUnavailable?: boolean;
}

export interface PullRequestBarData {
  /** "owner/name"; the bar shows the name. */
  repository: string;
  branch: string;
  /** The branch it merges into, e.g. "main". */
  base?: string;
  branchUrl?: string;
  /** Where to open a pull request for the branch, before there is one. */
  createUrl?: string;
  /** False when the branch has not been pushed yet. */
  published?: boolean;
  pullRequest?: PullRequest | null;
}

export type PullRequestAction = "open" | "create" | "check" | "branch";

export interface PullRequestBarProps {
  data?: PullRequestBarData | null;
  /** A failed refresh, shown above the bar until dismissed. */
  error?: string | null;
  /** A refresh is running: the refresh icon spins and the bar is aria-busy. */
  loading?: boolean;
  onRefresh?: () => void;
  onDismissError?: () => void;
  /** Hosts that open links themselves (an IDE, a desktop app) take every navigation here; without it links open in a new tab. */
  onNavigate?: (url: string, action: PullRequestAction) => void;
  /** Your own controls at the end of the bar, e.g. Merge. */
  actions?: ReactNode;
  className?: string;
}

type Tone = "merged" | "failure" | "warning" | "neutral" | "success";

/** The one-word state of a pull request, in the order a reviewer cares about. */
export function mergeStatus(pr: PullRequest): { label: string; tone: Tone } {
  if (pr.state === "merged") return { label: "Merged", tone: "merged" };
  if (pr.state === "closed") return { label: "Closed", tone: "failure" };
  if (pr.draft) return { label: "Draft", tone: "neutral" };
  if (pr.mergeable === "conflicting" || pr.mergeState === "dirty") return { label: "Conflicts", tone: "failure" };
  if (pr.mergeState === "blocked") return { label: "Review required", tone: "warning" };
  if (pr.mergeState === "behind") return { label: "Behind base", tone: "warning" };
  if (pr.mergeState === "unstable") return { label: "Checks failing", tone: "failure" };
  if (pr.mergeable === "unknown" || pr.mergeState === "unknown") return { label: "Checking merge", tone: "neutral" };
  if (pr.mergeState === "clean") return { label: "Ready to merge", tone: "success" };
  return { label: "No conflicts", tone: "neutral" };
}

export type ChecksSummary = "unavailable" | "none" | "pending" | "success" | "failure" | "skipped";

/** One state for all the checks: any failure fails, then any pending is pending. */
export function summarizeChecks(pr: PullRequest): ChecksSummary {
  const checks = pr.checks;
  if (!checks || pr.checksUnavailable) return "unavailable";
  if (!checks.length) return "none";
  if (checks.some((c) => c.state === "failure")) return "failure";
  if (checks.some((c) => c.state === "pending")) return "pending";
  if (checks.every((c) => c.state === "skipped")) return "skipped";
  return "success";
}

const TONE_INK: Record<Tone, string> = {
  merged: "text-violet-700 dark:text-violet-400",
  failure: "text-red-700 dark:text-red-400",
  warning: "text-amber-700 dark:text-amber-400",
  neutral: "text-muted-foreground",
  success: "text-emerald-700 dark:text-emerald-400",
};
const CI_LABEL: Record<ChecksSummary, string> = { unavailable: "CI unavailable", none: "No checks", pending: "CI running", success: "CI passed", failure: "CI failed", skipped: "CI skipped" };
const CHECK_WORD: Record<CheckState, string> = { pending: "Running", success: "Passed", failure: "Failed", skipped: "Skipped" };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Branch, pull request, draft, merged and closed glyphs: circles and lines, drawn here. */
function PrIcon({ kind, className }: { kind: "branch" | "open" | "draft" | "merged" | "closed"; className?: string }) {
  return (
    <svg {...S} className={cn("size-4 flex-none", className)}>
      <circle cx="4.5" cy="3.5" r="1.5" />
      <circle cx="4.5" cy="12.5" r="1.5" />
      {kind === "branch" ? (
        <>
          <circle cx="11.5" cy="5" r="1.5" />
          <path d="M4.5 5v6M11.5 6.5c0 3-7 2-7 4.5" />
        </>
      ) : kind === "merged" ? (
        <>
          <circle cx="11.5" cy="9" r="1.5" />
          <path d="M4.5 5v6M4.5 5c0 2.5 2.5 4 5.5 4" />
        </>
      ) : (
        <>
          <path d="M4.5 5v6" />
          <circle cx="11.5" cy="12.5" r="1.5" />
          {kind === "closed" ? <path d="m10 3 3 3m0-3-3 3M11.5 8.5V11" /> : kind === "draft" ? <path d="M11.5 4v.01M11.5 7v.01M11.5 10v.5" /> : <path d="M11.5 11V6a2 2 0 0 0-2-2H7m1.5-1.5L7 4l1.5 1.5" />}
        </>
      )}
    </svg>
  );
}

function CheckGlyph({ state }: { state: CheckState | ChecksSummary }) {
  const ink = state === "success" ? "text-emerald-600 dark:text-emerald-400" : state === "failure" ? "text-red-600 dark:text-red-400" : state === "pending" ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground";
  if (state === "pending")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none animate-spin motion-reduce:animate-none", ink)}>
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <path d="M13.5 8A5.5 5.5 0 0 0 8 2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...S} strokeWidth={1.8} className={cn("size-3.5 flex-none", ink)}>
      {state === "success" ? <path d="m4 8.3 2.6 2.6L12 5.3" /> : state === "failure" ? <path d="m5 5 6 6m0-6-6 6" /> : <path d="M5 8h6" />}
    </svg>
  );
}

const LINK = cn("rounded-[4px] underline-offset-2 hover:underline", focusRing);

/** A link that a host can take over: an <a> in a browser, a button that calls onNavigate inside an app. */
function Nav({ url, action, onNavigate, className, label, children }: { url: string; action: PullRequestAction; onNavigate?: PullRequestBarProps["onNavigate"]; className?: string; label?: string; children: ReactNode }) {
  const href = safeHref(url);
  if (onNavigate)
    return (
      <button type="button" aria-label={label} className={cn(LINK, "cursor-pointer", className)} onClick={() => onNavigate(url, action)}>
        {children}
      </button>
    );
  if (!href) return <span className={className}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label ? `${label} (opens in a new tab)` : undefined} className={cn(LINK, className)}>
      {children}
    </a>
  );
}

/** The branch an agent works on and its pull request, in one line above the thread or composer. */
export function PullRequestBar({ data, error, loading = false, onRefresh, onDismissError, onNavigate, actions, className }: PullRequestBarProps) {
  const pr = data?.pullRequest ?? null;
  const checksId = useId();
  if (!error && !data) return null;
  const status = pr ? mergeStatus(pr) : null;
  const ci = pr ? summarizeChecks(pr) : "none";
  const kind = pr ? (pr.state === "merged" ? "merged" : pr.state === "closed" ? "closed" : pr.draft ? "draft" : "open") : "branch";
  const repoName = data?.repository.split("/").pop() ?? "";
  const failing = pr?.checks?.filter((c) => c.state === "failure").length ?? 0;

  return (
    <section data-slot="pull-request-bar" aria-label="Pull request" aria-busy={loading || undefined} className={cn("@container min-w-0 rounded-[12px] border border-border bg-card text-[12.5px] text-card-foreground", className)}>
      {error ? (
        <div role="alert" className="flex items-start gap-2 border-b border-border px-3 py-2 text-red-700 dark:text-red-400">
          <svg {...S} className="mt-px size-3.5 flex-none">
            <circle cx="8" cy="8" r="6" />
            <path d="M8 5v3.5M8 11v.01" />
          </svg>
          <p className="min-w-0 flex-1 break-words">{error}</p>
          {onDismissError ? (
            <button type="button" aria-label="Dismiss error" onClick={onDismissError} className={cn("-my-0.5 flex size-5 flex-none cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-9", focusRing)}>
              <svg {...S} className="size-3">
                <path d="m4 4 8 8m0-8-8 8" />
              </svg>
            </button>
          ) : null}
        </div>
      ) : null}
      {data ? (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
          <div className="flex min-w-0 flex-[1_1_14rem] items-center gap-2">
            <PrIcon kind={kind} className={status ? TONE_INK[status.tone] : "text-muted-foreground"} />
            {pr ? (
              <>
                <Nav url={pr.url} action="open" onNavigate={onNavigate} label={`Pull request #${pr.number}: ${pr.title}`} className="flex-none font-medium tabular-nums">
                  #{pr.number}
                </Nav>
                <span className={cn("flex-none font-medium", status && TONE_INK[status.tone])}>{status?.label}</span>
              </>
            ) : null}
            <span className="relative min-w-0 truncate text-muted-foreground" title={`${data.repository} · ${data.branch}${data.base ? ` → ${data.base}` : ""}`}>
              <span className="hidden @md:inline">
                {repoName}
                <span aria-hidden="true"> · </span>
                <span className="sr-only">, branch </span>
              </span>
              {data.branchUrl ? (
                <Nav url={data.branchUrl} action="branch" onNavigate={onNavigate} className="font-mono text-[12px] text-foreground/80">
                  {data.branch}
                </Nav>
              ) : (
                <span className="font-mono text-[12px] text-foreground/80">{data.branch}</span>
              )}
              {data.base ? (
                <>
                  <span aria-hidden="true"> → </span>
                  <span className="sr-only"> into </span>
                  <span className="font-mono text-[12px]">{data.base}</span>
                </>
              ) : null}
            </span>
          </div>
          <div className="ml-auto flex flex-none items-center gap-2">
            {!pr && data.published === false ? <span className="text-muted-foreground">Not pushed yet</span> : null}
            {!pr && data.createUrl ? (
              <Nav url={data.createUrl} action="create" onNavigate={onNavigate} className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-border px-2.5 font-medium no-underline hover:bg-foreground/[0.04] hover:no-underline">
                Create PR
                <svg {...S} className="size-3">
                  <path d="M6 3.5h6.5V10M12.5 3.5 4 12" />
                </svg>
              </Nav>
            ) : null}
            {pr && pr.additions !== undefined && pr.deletions !== undefined ? (
              <span className="flex-none tabular-nums" title={`${pr.additions} additions, ${pr.deletions} deletions`}>
                <span className="sr-only">{`${pr.additions} additions, ${pr.deletions} deletions`}</span>
                <span aria-hidden="true">
                  <span className="text-emerald-700 dark:text-emerald-400">+{pr.additions.toLocaleString("en-US")}</span> <span className="text-red-700 dark:text-red-400">−{pr.deletions.toLocaleString("en-US")}</span>
                </span>
              </span>
            ) : null}
            {pr ? (
              <Popover
                aria-label={`Checks for #${pr.number}`}
                align="end"
                className="w-72 max-w-[calc(100vw-24px)] p-0"
                trigger={
                  <button type="button" aria-label={`${CI_LABEL[ci]}${failing ? `, ${failing} failing` : ""}: show checks`} className={cn("inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-[8px] bg-foreground/[0.05] px-2 font-medium hover:bg-foreground/[0.09] aria-expanded:bg-foreground/[0.09]", focusRing)}>
                    <CheckGlyph state={ci} />
                    {CI_LABEL[ci]}
                    <svg {...S} className="size-3 text-muted-foreground">
                      <path d="m4.5 6 3.5 3.5L11.5 6" />
                    </svg>
                  </button>
                }
              >
                <div id={checksId} className="flex flex-col">
                  <p className="border-b border-border px-3 py-2 text-[12.5px] font-medium">
                    Checks for #{pr.number}
                    {pr.checks?.length ? <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{`${pr.checks.filter((c) => c.state === "success").length} of ${pr.checks.length} passed`}</span> : null}
                  </p>
                  {ci === "unavailable" ? (
                    <p className="px-3 py-3 text-[12.5px] text-muted-foreground">The checks could not be loaded. Refresh to try again.</p>
                  ) : ci === "none" ? (
                    <p className="px-3 py-3 text-[12.5px] text-muted-foreground">No checks reported for this pull request.</p>
                  ) : (
                    <ul className="max-h-64 overflow-y-auto py-1">
                      {pr.checks?.map((c, i) => (
                        <li key={`${c.name}:${i}`} className="flex items-start gap-2 px-3 py-1.5 text-[12.5px]">
                          <span className="mt-px">
                            <CheckGlyph state={c.state} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words">{c.url ? <Nav url={c.url} action="check" onNavigate={onNavigate} className="text-left">{c.name}</Nav> : c.name}</span>
                            {c.detail ? <span className="block text-[11.5px] text-muted-foreground">{c.detail}</span> : null}
                          </span>
                          <span className="flex-none text-[11.5px] text-muted-foreground">{CHECK_WORD[c.state]}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Popover>
            ) : null}
            {actions}
            {/* aria-disabled, not disabled: a disabled button drops the keyboard focus that just pressed it. */}
            {onRefresh ? (
              <button type="button" onClick={() => !loading && onRefresh()} aria-disabled={loading || undefined} aria-label="Refresh pull request status" className={cn("flex size-7 flex-none cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground aria-disabled:cursor-default aria-disabled:opacity-60 pointer-coarse:size-9", focusRing)}>
                <svg {...S} className={cn("size-3.5", loading && "animate-spin motion-reduce:animate-none")}>
                  <path d="M13 3.5V6.5H10" />
                  <path d="M12.6 6.4A5 5 0 1 0 13 9.5" />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {loading ? "Refreshing" : pr ? `#${pr.number} ${status?.label}. ${CI_LABEL[ci]}.` : ""}
      </span>
    </section>
  );
}

export default PullRequestBar;
