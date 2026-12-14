"use client";
/** @registry name="stream-status" type="ui" title="Stream Status" description="One line under a streaming reply that says what is happening to it: generating with Stop, stopped with Continue, cut at the length limit, connection lost, reconnecting with a countdown, resumed, or failed with Retry." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/connection-state.tsx,
 * stopped-run.tsx and error-state.tsx @37792a4.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";

export type StreamStatusValue = "idle" | "streaming" | "stopped" | "length" | "dropped" | "reconnecting" | "resumed" | "error";

export interface StreamStatusProps {
  /** What is happening to the reply. "idle" renders nothing. */
  status: StreamStatusValue;
  /** Output tokens so far (streaming, stopped, length). */
  tokens?: number;
  /** Reconnecting: this attempt and the most there will be. */
  attempt?: number;
  maxAttempts?: number;
  /** Reconnecting: when the next attempt starts (epoch ms). Counts down "in 3s". */
  retryAt?: number;
  /** Resumed: tokens recovered after the reconnect. */
  resumedTokens?: number;
  /** Error: the headline. Default "The reply failed". */
  title?: ReactNode;
  /** Error: what went wrong; stopped: why ("Stopped by you"). */
  detail?: ReactNode;
  onStop?: () => void;
  onContinue?: () => void;
  onDiscard?: () => void;
  onReconnect?: () => void;
  onRetry?: () => void;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  stop: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.5" />
    </svg>
  ),
  stopped: (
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
  offline: (
    <svg {...svg}>
      <path d="M2 2l12 12M5.2 5.3A4 4 0 0 0 4.5 13h7M9 4.2A4 4 0 0 1 12.7 7.6 2.75 2.75 0 0 1 13.6 12" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  alert: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 10.75v.01" />
    </svg>
  ),
  retry: (
    <svg {...svg}>
      <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />
    </svg>
  ),
  arrow: (
    <svg {...svg}>
      <path d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />
    </svg>
  ),
};

const SPOKEN: Record<StreamStatusValue, string> = {
  idle: "",
  streaming: "Generating a reply",
  stopped: "Reply stopped",
  length: "Reply cut off at the length limit",
  dropped: "Connection lost",
  reconnecting: "Reconnecting",
  resumed: "Back online",
  error: "",
};

const fmt = (n: number) => n.toLocaleString("en-US");
const tokensText = (n?: number) => (n === undefined ? null : `${fmt(n)} ${n === 1 ? "token" : "tokens"}`);

/** Seconds until `at`, ticking each second while there is one. */
function useCountdown(at: number | undefined): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (at === undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [at]);
  return at === undefined || now === null ? null : Math.max(0, Math.ceil((at - now) / 1000));
}

/** Three dots that breathe while the reply streams (still with reduced motion). */
const Dots = () => (
  <span aria-hidden="true" className="flex items-center gap-[3px]">
    {[0, 1, 2].map((i) => (
      <span key={i} className="size-1 rounded-full bg-current motion-safe:animate-[su-breathe-dot_1.2s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.16}s` }} />
    ))}
  </span>
);

const Meta = ({ children }: { children: ReactNode }) => <span className="flex-none font-mono text-[11.5px] leading-5 text-muted-foreground tabular-nums">{children}</span>;

/** The visible line (or error panel) for a status. */
function Body({ status, tokens, attempt, maxAttempts, retryAt, resumedTokens, title, detail, onStop, onContinue, onDiscard, onReconnect, onRetry, className }: StreamStatusProps) {
  const left = useCountdown(status === "reconnecting" ? retryAt : undefined);
  if (status === "idle") return null;

  if (status === "error") {
    return (
      <div
        key="error"
        role="alert"
        data-slot="stream-status"
        className={cn(
          "flex w-full items-start gap-2.5 rounded-xl bg-red-500/[0.06] px-3.5 py-3 text-[13px] shadow-[0_0_0_1px_rgb(239_68_68/0.14)] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] dark:bg-red-500/10 dark:shadow-[0_0_0_1px_rgb(248_113_113/0.18)]",
          className,
        )}
      >
        <span className="mt-px size-4 flex-none text-red-600 dark:text-red-400 [&>svg]:size-full">{I.alert}</span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-red-700 dark:text-red-300">{title ?? "The reply failed"}</p>
          {detail && <p className="mt-0.5 leading-snug text-red-700/80 dark:text-red-300/80">{detail}</p>}
        </div>
        {onRetry && (
          <Button size="sm" variant="ghost" icon={I.retry} onClick={onRetry} className="-my-1 -mr-1.5 text-red-700 not-disabled:hover:bg-red-500/10 not-disabled:hover:text-red-800 dark:text-red-300 dark:not-disabled:hover:text-red-200">
            Retry
          </Button>
        )}
      </div>
    );
  }

  let icon: ReactNode;
  let text: ReactNode;
  let meta: ReactNode = null;
  let actions: ReactNode = null;
  let tone = "text-muted-foreground";
  switch (status) {
    case "streaming":
      icon = <Dots />;
      text = "Generating";
      meta = tokensText(tokens);
      actions = onStop && (
        <Button size="sm" variant="secondary" icon={I.stop} onClick={onStop}>
          Stop
        </Button>
      );
      break;
    case "stopped":
      icon = I.stopped;
      text = detail ?? "Stopped";
      meta = tokensText(tokens);
      actions = (
        <>
          {onContinue && (
            <Button size="sm" variant="ghost" iconRight={I.arrow} onClick={onContinue}>
              Continue
            </Button>
          )}
          {onDiscard && (
            <Button size="sm" variant="ghost" onClick={onDiscard}>
              Discard
            </Button>
          )}
        </>
      );
      break;
    case "length":
      icon = I.length;
      text = "Cut off at the length limit";
      meta = tokensText(tokens);
      actions = onContinue && (
        <Button size="sm" variant="ghost" iconRight={I.arrow} onClick={onContinue}>
          Continue
        </Button>
      );
      break;
    case "dropped":
      icon = I.offline;
      tone = "text-amber-700 dark:text-amber-400";
      text = "Connection lost. The reply keeps going on the server.";
      actions = onReconnect && (
        <Button size="sm" variant="ghost" onClick={onReconnect}>
          Reconnect
        </Button>
      );
      break;
    case "reconnecting":
      icon = <Spinner className="size-3.5" label="" />;
      text = left ? `Reconnecting in ${left}s` : "Reconnecting";
      meta = attempt !== undefined ? `attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : null;
      // Kept for the whole state (not only while counting down), so a focused button never disappears under the reader.
      actions = onReconnect && (
        <Button size="sm" variant="ghost" onClick={onReconnect}>
          Try now
        </Button>
      );
      break;
    case "resumed":
      icon = I.check;
      tone = "text-emerald-700 dark:text-emerald-400";
      text = "Back online, picked up where it left off";
      meta = resumedTokens !== undefined ? `+${fmt(resumedTokens)} tokens` : null;
      break;
  }

  return (
    <div data-slot="stream-status" data-status={status} className={cn("flex min-h-9 w-full flex-wrap items-center gap-x-2.5 text-[13px]", className)}>
      <div key={status} className="flex min-w-0 flex-[1_1_10rem] items-start gap-2 py-2 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
        <span className={cn("grid h-5 w-4 flex-none place-items-center [&>svg]:size-3.5", tone)}>{icon}</span>
        {/* On a narrow row the count drops under the words instead of squeezing them, and the buttons stay on the line. */}
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className={cn("min-w-0 leading-5", status === "dropped" || status === "resumed" ? tone : "text-foreground/80")}>{text}</span>
          {meta && <Meta>{meta}</Meta>}
        </span>
      </div>
      {actions && <div className={cn("ml-auto flex flex-none items-center gap-1", status !== "streaming" && "-mr-1.5")}>{actions}</div>}
    </div>
  );
}

/**
 * The state of a streaming reply, in one quiet line under it: generating (with Stop), stopped (Continue, Discard),
 * cut at the length limit (Continue), connection lost (Reconnect), reconnecting (attempt and countdown), resumed,
 * or an error panel with Retry. Changes are announced politely; an error is an alert.
 */
export function StreamStatus(props: StreamStatusProps) {
  const { status, attempt, maxAttempts } = props;
  const box = useRef<HTMLDivElement>(null);
  /** Focus was on one of our buttons and has not been moved elsewhere on purpose. */
  const holding = useRef(false);
  // A state change can remove the focused button (Stop, Discard, Reconnect): keep focus here, on the new state's first
  // button or on the status itself, instead of letting it fall to the page.
  useLayoutEffect(() => {
    const el = box.current;
    if (!holding.current || !el || document.activeElement !== document.body) return;
    (el.querySelector<HTMLElement>("button") ?? el).focus({ preventScroll: true });
  });
  return (
    <div
      ref={box}
      tabIndex={-1}
      onFocus={() => (holding.current = true)}
      onBlur={(e) => {
        const to = e.relatedTarget as Node | null;
        // Moving to another control, or clicking empty page while the button is still there, lets go.
        if (to ? !box.current?.contains(to) : e.target.isConnected) holding.current = false;
      }}
      className="w-full outline-none"
    >
      {/* One stable live region with a short message per state: token counts and countdowns are not read on every tick. */}
      <span role="status" className="sr-only">
        {SPOKEN[status]}
        {status === "reconnecting" && attempt !== undefined ? `, attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : ""}
      </span>
      <Body {...props} />
    </div>
  );
}

export default StreamStatus;
