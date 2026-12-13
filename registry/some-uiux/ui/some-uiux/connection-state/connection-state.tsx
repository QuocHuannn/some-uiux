"use client";
/** @registry name="connection-state" type="ui" title="Connection State" description="A slim banner across the top of a chat that says whether the app can reach its server: offline with the messages held to send, reconnecting with a backoff countdown and Try now, a slow or degraded provider, and back online, which folds away on its own." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/connection-state.tsx @ec26e44.
 * Rewritten as a thread-level banner (the per-reply line is stream-status): held sends, backoff, degraded provider, browser online events.
 */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";

export type ConnectionStatus = "online" | "offline" | "reconnecting" | "degraded" | "restored";

export interface ConnectionStateProps {
  /** What the app knows about its connection. "online" shows nothing. */
  status: ConnectionStatus;
  /** Reconnecting: this attempt and the most there will be ("attempt 2 of 5"). */
  attempt?: number;
  maxAttempts?: number;
  /** Reconnecting: when the next attempt starts (epoch ms). Counts down "in 4s". */
  retryAt?: number;
  /** Messages written while offline that will send once the connection is back. */
  pending?: number;
  /** Degraded: what is slow ("Provider A is answering slowly"). */
  detail?: ReactNode;
  /** Degraded: a link to the status page. */
  statusHref?: string;
  /** Offline and reconnecting: a "Try now" button. */
  onRetry?: () => void;
  /** Degraded: a close button. */
  onDismiss?: () => void;
  /** Restored: how long "Back online" stays before the banner folds away (ms). Default 2400. */
  restoredFor?: number;
  /** Called when the restored banner has folded away, so you can set status back to "online". */
  onSettled?: () => void;
  /**
   * Where focus goes when the banner folds while it holds focus (usually the composer's text field). Without it, a
   * focused "Back online" banner stays until focus leaves it, instead of dropping focus to the page.
   */
  returnFocus?: () => HTMLElement | null | undefined;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  offline: (
    <svg {...svg}>
      <path d="M2 2l12 12M5.2 5.3A4 4 0 0 0 4.5 13h7M9 4.2A4 4 0 0 1 12.7 7.6 2.75 2.75 0 0 1 13.6 12" />
    </svg>
  ),
  slow: (
    <svg {...svg}>
      <path d="M8 2.5L14 13H2L8 2.5Z" />
      <path d="M8 6.5v3M8 11.25v.01" />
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
  out: (
    <svg {...svg}>
      <path d="M6.5 3.5h-3v9h9v-3M9 3h4v4M13 3L7.5 8.5" />
    </svg>
  ),
};

/** Exponential backoff: 1s, 2s, 4s… capped at `max`. Attempt counts from 1. */
export function backoffDelay(attempt: number, base = 1000, max = 30000): number {
  return Math.min(max, base * 2 ** Math.max(0, attempt - 1));
}

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** The browser's own idea of being online (navigator.onLine and its events). True on the server. */
export function useBrowserOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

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

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

const TONE: Record<Exclude<ConnectionStatus, "online">, string> = {
  offline: "bg-amber-500/[0.07] text-amber-800 shadow-[0_0_0_1px_rgb(245_158_11/0.22)] dark:bg-amber-500/10 dark:text-amber-300 dark:shadow-[0_0_0_1px_rgb(251_191_36/0.2)]",
  reconnecting: "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]",
  degraded: "bg-amber-500/[0.07] text-amber-800 shadow-[0_0_0_1px_rgb(245_158_11/0.22)] dark:bg-amber-500/10 dark:text-amber-300 dark:shadow-[0_0_0_1px_rgb(251_191_36/0.2)]",
  restored: "bg-emerald-500/[0.07] text-emerald-800 shadow-[0_0_0_1px_rgb(16_185_129/0.22)] dark:bg-emerald-500/10 dark:text-emerald-300 dark:shadow-[0_0_0_1px_rgb(52_211_153/0.2)]",
};

/**
 * A banner for the top of a chat that says whether the app can reach its server. It opens and folds with a height
 * ease (instant with reduced motion), announces each change once in a polite live region, and keeps focus inside when
 * the button you were on disappears.
 */
export function ConnectionState({ status, attempt, maxAttempts, retryAt, pending = 0, detail, statusHref, onRetry, onDismiss, restoredFor = 2400, onSettled, returnFocus, className }: ConnectionStateProps) {
  const left = useCountdown(status === "reconnecting" ? retryAt : undefined);
  // The restored banner stays a moment, then folds; `shown` keeps the last visible state while it folds.
  const [folded, setFolded] = useState(false);
  const [shown, setShown] = useState<Exclude<ConnectionStatus, "online">>(status === "online" ? "restored" : status);
  if (status !== "online" && status !== shown) setShown(status);
  if (status !== "restored" && status !== "online" && folded) setFolded(false);
  const settled = useRef(onSettled);
  const back = useRef(returnFocus);
  useEffect(() => {
    settled.current = onSettled;
    back.current = returnFocus;
  });
  const box = useRef<HTMLDivElement>(null);
  /** The restored banner wanted to fold while it held focus and had nowhere to send it: fold once focus leaves. */
  const foldOnBlur = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fold = () => {
    foldOnBlur.current = false;
    setFolded(true);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settled.current?.(), 300);
  };
  const foldRef = useRef(fold);
  useEffect(() => {
    foldRef.current = fold;
  });
  useEffect(() => {
    foldOnBlur.current = false;
    if (status !== "restored") return;
    const t = setTimeout(() => {
      const el = box.current;
      if (el?.contains(document.activeElement)) {
        const to = back.current?.();
        if (!to) {
          foldOnBlur.current = true;
          return;
        }
        to.focus({ preventScroll: true });
      }
      foldRef.current();
    }, restoredFor);
    return () => clearTimeout(t);
  }, [status, restoredFor]);
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const open = status !== "online" && !folded;
  // Folding (dismissed, or set back to online) while focus is inside: hand focus to returnFocus before the banner turns inert.
  useLayoutEffect(() => {
    const el = box.current;
    if (open || !el || !(el.contains(document.activeElement) || (el.dataset.held && document.activeElement === document.body))) return;
    delete el.dataset.held;
    back.current?.()?.focus({ preventScroll: true });
  }, [open]);
  // A change that removes the focused button (Try now, Close) moves focus to the banner instead of the page.
  useEffect(() => {
    const el = box.current;
    if (!open || !el || document.activeElement !== document.body || !el.dataset.held) return;
    (el.querySelector<HTMLElement>("button, a") ?? el).focus({ preventScroll: true });
  });

  const held = pending > 0 ? `${plural(pending, "message")} will send when you're back` : null;
  let icon: ReactNode = null;
  let text: ReactNode = null;
  let meta: ReactNode = null;
  let actions: ReactNode = null;
  switch (shown) {
    case "offline":
      icon = I.offline;
      text = "You're offline";
      meta = held ?? "Messages you write will wait here";
      actions = onRetry && (
        <Button size="xs" variant="ghost" onClick={onRetry} className="text-current not-disabled:hover:bg-amber-500/12 not-disabled:hover:text-current">
          Try now
        </Button>
      );
      break;
    case "reconnecting":
      icon = <Spinner className="size-3.5 text-muted-foreground" label="" />;
      text = left ? `Reconnecting in ${left}s` : "Reconnecting";
      meta = [attempt !== undefined ? `attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : null, held].filter(Boolean).join(" · ") || null;
      actions = onRetry && (
        <Button size="xs" variant="ghost" onClick={onRetry}>
          Try now
        </Button>
      );
      break;
    case "degraded":
      icon = I.slow;
      text = detail ?? "Replies are slower than usual";
      actions = (
        <>
          {statusHref && (
            <a href={statusHref} target="_blank" rel="noreferrer" className="inline-flex h-6 items-center gap-1 rounded-[7px] px-2 text-[12px] font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:size-3.5 pointer-coarse:h-8">
              Status
              {I.out}
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {onDismiss && <Button size="xs" variant="ghost" icon={I.close} aria-label="Dismiss" onClick={onDismiss} className="text-current not-disabled:hover:bg-amber-500/12 not-disabled:hover:text-current" />}
        </>
      );
      break;
    case "restored":
      icon = I.check;
      text = "Back online";
      meta = pending > 0 ? `sending ${plural(pending, "held message")}` : null;
      break;
  }

  const spoken = status === "online" ? "" : status === "offline" ? `You're offline.${held ? ` ${held}.` : ""}` : status === "reconnecting" ? `Reconnecting${attempt ? `, attempt ${attempt}${maxAttempts ? ` of ${maxAttempts}` : ""}` : ""}` : status === "degraded" ? "Replies are slower than usual" : "Back online";

  return (
    <div data-slot="connection-state" data-status={status} className={cn("w-full", className)}>
      <span role="status" className="sr-only">
        {spoken}
      </span>
      <div className={cn("grid transition-[grid-template-rows,opacity] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!open}>
        <div className="min-h-0 overflow-hidden p-px">
          <div
            ref={box}
            tabIndex={-1}
            onFocus={() => box.current && (box.current.dataset.held = "1")}
            onBlur={(e) => {
              const to = e.relatedTarget as Node | null;
              if (box.current && (to ? !box.current.contains(to) : e.target.isConnected)) {
                delete box.current.dataset.held;
                if (foldOnBlur.current) fold();
              }
            }}
            className={cn("flex min-h-10 flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-xl px-3 py-1.5 text-[13px] outline-none", TONE[shown])}
          >
            <span key={shown} className="flex min-w-0 flex-[1_1_12rem] items-start gap-2 py-1 animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]">
              <span className="grid h-5 w-4 flex-none place-items-center [&>svg]:size-3.5">{icon}</span>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <span className="font-medium leading-5">{text}</span>
                {meta && <span className="text-[12px] leading-5 opacity-80 tabular-nums">{meta}</span>}
              </span>
            </span>
            {actions && <span className="-mr-1 ml-auto flex flex-none items-center gap-0.5">{actions}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConnectionState;
