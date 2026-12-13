"use client";
/** @registry name="run-stopped" type="ui" title="Run Stopped" description="How an agent turn ended when it did not finish: why it stopped (you, the length limit, the step limit, a timeout, a policy, a full context) with the actions that fit each reason, and a retryable error row that knows rate limits, overload, network and server errors." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/stopped-run.tsx
 * and error-state.tsx @ec26e44. Rewritten as an end-of-turn footer with a stop-reason taxonomy and typed errors.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";

export type StopReason = "user" | "length" | "steps" | "timeout" | "policy" | "context";

export interface RunStoppedProps {
  /** Why the turn ended early. */
  reason: StopReason;
  /** Output tokens written before the stop. */
  tokens?: number;
  /** Tool steps taken, and the limit (reason "steps"). */
  steps?: number;
  maxSteps?: number;
  /** How long the run went (ms), shown as "after 2m 05s". */
  elapsedMs?: number;
  /** Replaces the default explanation for the reason. */
  detail?: ReactNode;
  /** Pick up where it stopped (user, length, steps, timeout). */
  onContinue?: () => void;
  /** Run the turn again from the start. */
  onRegenerate?: () => void;
  /** Steps or length: allow more and continue ("Allow 25 more steps"). */
  onRaiseLimit?: () => void;
  raiseLabel?: string;
  /** Policy: edit the request instead. */
  onEdit?: () => void;
  /** Context full: start a new chat that carries a summary. */
  onNewChat?: () => void;
  /** Throw away the partial reply. */
  onDiscard?: () => void;
  className?: string;
}

export type RunErrorKind = "rate-limit" | "overloaded" | "network" | "server" | "auth";

export interface RunErrorProps {
  kind: RunErrorKind;
  /** Replaces the default headline. */
  title?: ReactNode;
  /** Replaces the default explanation. */
  detail?: ReactNode;
  /** When a retry is allowed or scheduled (epoch ms): "Retrying in 12s". */
  retryAt?: number;
  /** Automatic retries: this attempt and the most there will be. */
  attempt?: number;
  maxAttempts?: number;
  /** Shown with a copy button for support. */
  requestId?: string;
  /** Retry now. While a countdown runs it reads "Retry now". */
  onRetry?: () => void;
  /** Try another model instead ("Use Model B"). */
  onSwitchModel?: () => void;
  switchLabel?: string;
  /** Auth: fix the key or sign in again. */
  onFix?: () => void;
  fixLabel?: string;
  /** Close the row. */
  onDismiss?: () => void;
  /** "retrying" shows a quiet in-progress line instead of the panel. */
  retrying?: boolean;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  user: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4.5" y="4.5" width="7" height="7" rx="1.25" />
    </svg>
  ),
  length: (
    <svg {...svg}>
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h6" />
      <path d="M11 10l2.5 2.5M13.5 10L11 12.5" />
    </svg>
  ),
  steps: (
    <svg {...svg}>
      <circle cx="4" cy="4" r="1.5" />
      <circle cx="12" cy="8" r="1.5" />
      <circle cx="4" cy="12" r="1.5" />
      <path d="M5.5 4.5l5 3M10.5 8.5l-5 3" />
    </svg>
  ),
  timeout: (
    <svg {...svg}>
      <circle cx="8" cy="8.5" r="5.5" />
      <path d="M8 5.5v3l2 1.5M6.5 1.5h3" />
    </svg>
  ),
  policy: (
    <svg {...svg}>
      <path d="M8 1.75l5 2v4c0 3-2.2 5.3-5 6.5-2.8-1.2-5-3.5-5-6.5v-4l5-2Z" />
      <path d="M8 5.5v3M8 10.75v.01" />
    </svg>
  ),
  context: (
    <svg {...svg}>
      <rect x="2" y="3" width="12" height="10" rx="2" />
      <path d="M5 6.5h6M5 9.5h6" />
    </svg>
  ),
  arrow: (
    <svg {...svg}>
      <path d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />
    </svg>
  ),
  retry: (
    <svg {...svg}>
      <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />
    </svg>
  ),
  alert: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 10.75v.01" />
    </svg>
  ),
  copy: (
    <svg {...svg}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  close: (
    <svg {...svg}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  ),
};

const fmt = (n: number) => n.toLocaleString("en-US");

/** "45s", "2m 05s", "1h 02m". */
export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

const REASON: Record<StopReason, { label: string; detail: string }> = {
  user: { label: "Stopped by you", detail: "The reply so far is kept. Continue picks up from the last word." },
  length: { label: "Hit the length limit", detail: "The reply reached the most it may write in one turn." },
  steps: { label: "Hit the step limit", detail: "The agent used every tool step it was allowed for this turn." },
  timeout: { label: "Timed out", detail: "The run went on longer than this workspace allows." },
  policy: { label: "Stopped by a policy", detail: "Part of the request is not allowed here. Nothing after this point was written." },
  context: { label: "The chat is full", detail: "This conversation no longer fits the model's context. A new chat can carry a summary of it." },
};

/** Seconds until `at`, ticking while there is one. Null until mounted, so the server and the first client render match. */
function useCountdown(at: number | undefined): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (at === undefined) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [at]);
  return at === undefined || now === null ? null : Math.max(0, Math.ceil((at - now) / 1000));
}

/**
 * The footer of an agent turn that ended early: a reason chip, what it means, and the actions that fit that reason.
 * Policy stops offer no Continue; a full context offers a new chat instead.
 */
export function RunStopped({ reason, tokens, steps, maxSteps, elapsedMs, detail, onContinue, onRegenerate, onRaiseLimit, raiseLabel, onEdit, onNewChat, onDiscard, className }: RunStoppedProps) {
  const r = REASON[reason];
  const facts = [
    tokens !== undefined ? `${fmt(tokens)} ${tokens === 1 ? "token" : "tokens"}` : null,
    steps !== undefined ? `${fmt(steps)}${maxSteps ? ` of ${fmt(maxSteps)}` : ""} steps` : null,
    elapsedMs !== undefined ? `after ${formatElapsed(elapsedMs)}` : null,
  ].filter(Boolean);
  const canContinue = reason !== "policy" && reason !== "context";
  const danger = reason === "policy";

  return (
    <div data-slot="run-stopped" data-reason={reason} role="group" aria-label={r.label} className={cn("flex w-full flex-col gap-2.5 border-t border-border/70 pt-3 text-[13px]", className)}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium [&>svg]:size-3.5", danger ? "bg-red-500/10 text-red-700 dark:bg-red-500/14 dark:text-red-300" : reason === "user" ? "bg-muted text-muted-foreground" : "bg-amber-500/12 text-amber-800 dark:bg-amber-500/14 dark:text-amber-300")}>
          {I[reason]}
          {r.label}
        </span>
        {facts.length > 0 && <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{facts.join(" · ")}</span>}
      </div>
      <p className="leading-snug text-muted-foreground text-pretty">{detail ?? r.detail}</p>
      <div className="flex flex-wrap items-center gap-1">
        {canContinue && onContinue && (
          <Button size="sm" variant="secondary" iconRight={I.arrow} onClick={onContinue}>
            Continue
          </Button>
        )}
        {(reason === "steps" || reason === "length") && onRaiseLimit && (
          <Button size="sm" variant="ghost" onClick={onRaiseLimit}>
            {raiseLabel ?? (reason === "steps" ? "Allow more steps" : "Allow a longer reply")}
          </Button>
        )}
        {reason === "context" && onNewChat && (
          <Button size="sm" variant="secondary" iconRight={I.arrow} onClick={onNewChat}>
            New chat with a summary
          </Button>
        )}
        {reason === "policy" && onEdit && (
          <Button size="sm" variant="secondary" onClick={onEdit}>
            Edit the request
          </Button>
        )}
        {onRegenerate && reason !== "context" && (
          <Button size="sm" variant="ghost" icon={I.retry} onClick={onRegenerate}>
            Regenerate
          </Button>
        )}
        {onDiscard && (
          <Button size="sm" variant="ghost" onClick={onDiscard} className="ml-auto">
            Discard
          </Button>
        )}
      </div>
    </div>
  );
}

const ERROR: Record<RunErrorKind, { title: string; detail: string }> = {
  "rate-limit": { title: "Too many requests", detail: "You've hit the rate limit for this model. It lifts on its own." },
  overloaded: { title: "The model is overloaded", detail: "The provider is busy right now. We'll keep trying for a moment." },
  network: { title: "Couldn't reach the server", detail: "Check your connection. Nothing was charged for this reply." },
  server: { title: "Something went wrong on our side", detail: "The reply failed before it finished. Retrying usually works." },
  auth: { title: "The API key was rejected", detail: "The key for this provider is missing, expired or out of credit." },
};

/** A retryable error row for a failed turn: what failed, a countdown for scheduled retries, and the request id to copy. */
export function RunError({ kind, title, detail, retryAt, attempt, maxAttempts, requestId, onRetry, onSwitchModel, switchLabel, onFix, fixLabel, onDismiss, retrying, className }: RunErrorProps) {
  const left = useCountdown(retrying ? undefined : retryAt);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const e = ERROR[kind];

  if (retrying) {
    return (
      <div data-slot="run-error" data-kind={kind} role="status" className={cn("flex min-h-9 w-full items-center gap-2 text-[13px] text-muted-foreground animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]", className)}>
        <span className="grid size-4 place-items-center [&>svg]:size-3.5 motion-safe:[&>svg]:animate-spin">{I.retry}</span>
        Retrying{attempt ? ` · attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : ""}
      </div>
    );
  }

  const waiting = left !== null && left > 0;
  const copy = async () => {
    if (!requestId) return;
    await writeClipboard(requestId);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      data-slot="run-error"
      data-kind={kind}
      className={cn(
        "flex w-full items-start gap-2.5 rounded-xl bg-red-500/[0.06] px-3.5 py-3 text-[13px] shadow-[0_0_0_1px_rgb(239_68_68/0.14)] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] dark:bg-red-500/10 dark:shadow-[0_0_0_1px_rgb(248_113_113/0.18)]",
        className,
      )}
    >
      <span className="mt-px size-4 flex-none text-red-600 dark:text-red-400 [&>svg]:size-full">{I.alert}</span>
      <div className="min-w-0 flex-1">
        {/* Only the headline and explanation are the alert: the countdown below ticks every second and would re-read it. */}
        <div role="alert">
          <p className="font-medium text-red-700 dark:text-red-300">{title ?? e.title}</p>
          <p className="mt-0.5 leading-snug text-red-700/85 dark:text-red-300/85 text-pretty">{detail ?? e.detail}</p>
          <span className="sr-only">{[retryAt !== undefined ? " It will retry automatically." : "", attempt !== undefined ? ` Attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}.` : ""].join("")}</span>
        </div>
        {(waiting || attempt !== undefined) && (
          <p aria-hidden="true" className="mt-1 font-mono text-[11.5px] text-red-700/85 tabular-nums dark:text-red-300/85">
            {[waiting ? `retrying in ${left}s` : null, attempt !== undefined ? `attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : null].filter(Boolean).join(" · ")}
          </p>
        )}
        <div className="-ml-1.5 mt-2 flex flex-wrap items-center gap-1">
          {onRetry && (
            <Button size="xs" variant="ghost" icon={I.retry} onClick={onRetry} className="text-red-700 not-disabled:hover:bg-red-500/10 not-disabled:hover:text-red-800 dark:text-red-300 dark:not-disabled:hover:text-red-200">
              {waiting ? "Retry now" : "Retry"}
            </Button>
          )}
          {onSwitchModel && (
            <Button size="xs" variant="ghost" onClick={onSwitchModel} className="text-red-700 not-disabled:hover:bg-red-500/10 not-disabled:hover:text-red-800 dark:text-red-300 dark:not-disabled:hover:text-red-200">
              {switchLabel ?? "Use another model"}
            </Button>
          )}
          {onFix && (
            <Button size="xs" variant="ghost" onClick={onFix} className="text-red-700 not-disabled:hover:bg-red-500/10 not-disabled:hover:text-red-800 dark:text-red-300 dark:not-disabled:hover:text-red-200">
              {fixLabel ?? "Update the key"}
            </Button>
          )}
          {requestId && (
            <button
              type="button"
              onClick={copy}
              aria-label={`Copy request id ${requestId}`}
              className="ml-auto inline-flex h-6 max-w-full min-w-0 items-center gap-1 rounded-[7px] px-1.5 font-mono text-[11.5px] text-red-700/85 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:text-red-300/85 [&>svg]:size-3 [&>svg]:flex-none pointer-coarse:h-8"
            >
              <span className="truncate">{requestId}</span>
              {copied ? I.check : I.copy}
            </button>
          )}
          <span role="status" className="sr-only">
            {copied ? "Request id copied" : ""}
          </span>
        </div>
      </div>
      {onDismiss && <Button size="xs" variant="ghost" icon={I.close} aria-label="Dismiss error" onClick={onDismiss} className="-my-0.5 -mr-1.5 text-red-700 not-disabled:hover:bg-red-500/10 dark:text-red-300" />}
    </div>
  );
}

export default RunStopped;
