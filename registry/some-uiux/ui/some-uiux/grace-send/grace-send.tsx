"use client";
/** @registry name="grace-send" type="ui" title="Grace Send" description="A Send button with a change-of-mind window before anything leaves: pressing it starts a short countdown on a draining ring, Cancel or Escape stops it with nothing sent, Send now skips the wait. The window runs off a deadline, so re-renders and a throttled background tab cannot stretch or skip it; closing the tab mid-countdown asks first; a double press cannot cancel by accident." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/grace-send/grace-send.tsx @51b9077. */

/**
 * GraceSend: for sends you cannot recall (an announcement, a payout, a reply to a customer). Send starts a window of
 * `delay` ms. During it the control shows a ring that drains with the clock, the seconds left, Cancel and Send now;
 * Escape anywhere on the page cancels too. When the window ends `onSend` runs; a promise shows Sending…, then Sent, or
 * the failure with nothing sent so the person can try again. Your content is never touched: clear it in `onSend`.
 *
 * Timing: a deadline (performance.now) is the only clock. The display ticks every 100ms, a callback change or re-render
 * never restarts it, and a hidden tab sends on time (or holds the window while hidden with `pauseWhenHidden`). If the
 * component unmounts mid-window it sends at once by default (the person pressed Send), or cancels with
 * `onUnmount="cancel"`. Presses on Cancel and Send now within 400ms of starting are ignored and a held Enter counts
 * once, so a double press on Send cannot undo itself.
 *
 * Focus: starting from the Send button moves focus to Cancel; Cancel, Send now and the end of the window put it back
 * on the Send button (which stays focusable while busy). Started from elsewhere (a shortcut in your composer, through
 * the ref), focus is left where it is. Reduced motion: the ring steps once a second instead of draining.
 *
 * Changes from the source: the deadline in a ref read by one stable interval (the source re-subscribed on every render
 * with a new callback), unmount and hidden-tab behaviour, an imperative handle for composer shortcuts, focus only moved
 * when it was inside, the failure as an alert that keeps the button usable, Escape ignored when another handler took it.
 */

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export type GraceSendPhase = "idle" | "counting" | "pending" | "sent";

export interface GraceSendHandle {
  /** Starts the window, e.g. from Cmd/Ctrl+Enter in your composer. Ignored unless idle. */
  start: () => void;
  /** Stops a running window; nothing is sent. Returns true when there was one to stop. */
  cancel: () => boolean;
  /** Ends a running window now and sends. */
  sendNow: () => void;
}

export interface GraceSendProps {
  /** The send itself. Runs once, when the window ends or on Send now. Return a promise to show Sending…; a rejection shows the failure. */
  onSend: () => unknown;
  /** Called when the window is cancelled (button, Escape or the handle). */
  onCancel?: () => void;
  /** Called with each phase change. */
  onPhaseChange?: (phase: GraceSendPhase) => void;
  /** Length of the window, ms. Default 5000. */
  delay?: number;
  /** Idle label. Default a paper plane and "Send". */
  children?: ReactNode;
  disabled?: boolean;
  /** Text beside the ring. Default `Sending in 4s`. */
  countdownLabel?: (seconds: number) => string;
  cancelLabel?: string;
  sendNowLabel?: string;
  pendingLabel?: string;
  sentLabel?: string;
  /** Read out when cancelled. */
  cancelledText?: string;
  /** Shown when onSend fails. */
  failedText?: string;
  /** Under the controls while counting. */
  escapeHint?: string;
  /** ms the Sent state shows before returning to idle; 0 keeps it. Default 2000. */
  resetAfter?: number;
  /** Hold the window while the tab is hidden and resume on return. Default false: it sends on time. */
  pauseWhenHidden?: boolean;
  /** What happens to a running window when the component unmounts. Default "send". */
  onUnmount?: "send" | "cancel";
  /** Ask before the tab closes or reloads while counting or sending. Default true. */
  warnOnLeave?: boolean;
  /** "lg" (36px) or "md" (32px). Default "md". */
  size?: "md" | "lg";
  className?: string;
  ref?: Ref<GraceSendHandle>;
}

/** A press this soon after Send is the tail of the press that started it. */
const GUARD_MS = 400;
const R = 6.25;
const C = 2 * Math.PI * R;

const Plane = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.25 1.75 7 9M14.25 1.75 9.75 14.25 7 9 1.75 6.25z" />
  </svg>
);
const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-su-m="draw">
    <path className="su-m-stroke" pathLength={1} d="M3.5 8.5 6.5 11.5 12.5 5" />
  </svg>
);

export function GraceSend({
  onSend,
  onCancel,
  onPhaseChange,
  delay = 5000,
  children,
  disabled,
  countdownLabel = (s) => `Sending in ${s}s`,
  cancelLabel = "Cancel",
  sendNowLabel = "Send now",
  pendingLabel = "Sending…",
  sentLabel = "Sent",
  cancelledText = "Cancelled. Nothing was sent.",
  failedText = "Couldn’t send. Nothing went out, so you can try again.",
  escapeHint = "Press Escape to cancel.",
  resetAfter = 2000,
  pauseWhenHidden = false,
  onUnmount = "send",
  warnOnLeave = true,
  size = "md",
  className,
  ref,
}: GraceSendProps) {
  const [phase, setPhaseState] = useState<GraceSendPhase>("idle");
  const [left, setLeft] = useState(delay);
  const [note, setNote] = useState<"" | "cancelled" | "failed">("");
  const rootRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const phaseRef = useRef<GraceSendPhase>("idle");
  const deadline = useRef(0);
  const heldLeft = useRef<number | null>(null);
  const startedAt = useRef(0);
  const focusTo = useRef<"send" | "cancel" | null>(null);
  const liveId = useId();
  const latest = useRef({ onSend, onCancel, onPhaseChange, delay, pauseWhenHidden, onUnmount });
  useLayoutEffect(() => {
    latest.current = { onSend, onCancel, onPhaseChange, delay, pauseWhenHidden, onUnmount };
  });

  const setPhase = useCallback((next: GraceSendPhase) => {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhaseState(next);
    latest.current.onPhaseChange?.(next);
  }, []);

  /** True while focus is on one of our controls: only then do we move it. */
  const focusInside = () => !!rootRef.current?.contains(document.activeElement);

  const fire = useCallback(async () => {
    if (phaseRef.current !== "counting") return;
    if (focusInside()) focusTo.current = "send";
    setPhase("pending");
    try {
      await latest.current.onSend();
      // The phase can change while onSend runs (unmount, a new window); only a send still pending lands.
      if ((phaseRef.current as GraceSendPhase) === "pending") setPhase("sent");
    } catch {
      if ((phaseRef.current as GraceSendPhase) !== "pending") return;
      setNote("failed");
      setPhase("idle");
    }
  }, [setPhase]);

  const cancel = useCallback(() => {
    if (phaseRef.current !== "counting") return false;
    if (focusInside()) focusTo.current = "send";
    setNote("cancelled");
    setPhase("idle");
    latest.current.onCancel?.();
    return true;
  }, [setPhase]);

  const start = useCallback(() => {
    if (phaseRef.current !== "idle" && phaseRef.current !== "sent") return;
    if (document.activeElement === sendRef.current) focusTo.current = "cancel";
    startedAt.current = performance.now();
    deadline.current = startedAt.current + latest.current.delay;
    heldLeft.current = null;
    setLeft(latest.current.delay);
    setNote("");
    setPhase("counting");
  }, [setPhase]);

  useImperativeHandle(ref, () => ({ start, cancel, sendNow: () => void fire() }), [start, cancel, fire]);

  // Focus follows the face that replaced the focused control.
  useLayoutEffect(() => {
    const to = focusTo.current;
    if (!to) return;
    focusTo.current = null;
    (to === "cancel" ? cancelRef : sendRef).current?.focus();
  }, [phase]);

  // One clock for the whole window: the deadline. Display ticks only; nothing here restarts on re-render.
  useEffect(() => {
    if (phase !== "counting") return;
    const tick = () => {
      if (heldLeft.current !== null) return;
      const remaining = deadline.current - performance.now();
      if (remaining > 0) setLeft(remaining);
      else void fire();
    };
    const id = window.setInterval(tick, 100);
    const onVisibility = () => {
      if (!latest.current.pauseWhenHidden) return tick();
      if (document.hidden) heldLeft.current ??= Math.max(0, deadline.current - performance.now());
      else if (heldLeft.current !== null) {
        deadline.current = performance.now() + heldLeft.current;
        heldLeft.current = null;
        tick();
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      cancel();
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKey);
    };
  }, [phase, fire, cancel]);

  useEffect(() => {
    if (!warnOnLeave || (phase !== "counting" && phase !== "pending")) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [phase, warnOnLeave]);

  useEffect(() => {
    if (phase !== "sent" || resetAfter <= 0) return;
    const t = window.setTimeout(() => setPhase("idle"), resetAfter);
    return () => window.clearTimeout(t);
  }, [phase, resetAfter, setPhase]);

  // Unmounting mid-window: the person pressed Send, so send (or cancel, if asked). Never drop it silently.
  useEffect(
    () => () => {
      if (phaseRef.current !== "counting") return;
      phaseRef.current = "idle";
      if (latest.current.onUnmount === "cancel") latest.current.onCancel?.();
      else void Promise.resolve().then(() => latest.current.onSend()).catch(() => {});
    },
    [],
  );

  const settled = () => performance.now() - startedAt.current > GUARD_MS;
  const total = Math.max(1, delay);
  const seconds = Math.max(1, Math.ceil(left / 1000));
  // Reduced motion: the ring steps once a second instead of draining.
  const counting = phase === "counting";
  // Counting only ever starts from a press, so reading the media query here never runs on the server.
  const share = Math.min(1, counting && prefersReducedMotion() ? (seconds * 1000) / total : left / total);
  const btnSize = size === "lg" ? "lg" : "md";

  return (
    <div
      ref={rootRef}
      data-slot="grace-send"
      data-state={phase}
      // A held Enter clicks on every repeat, and focus moves Send → Cancel → Send: only the first press counts.
      onKeyDownCapture={(event) => event.key === "Enter" && event.repeat && event.preventDefault()}
      className={cn("inline-flex max-w-full flex-col items-start gap-1.5", className)}
    >
      <MotionStyle />
      {counting ? (
        <div role="group" aria-label={countdownLabel(seconds)} aria-describedby={liveId} className="flex max-w-full flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-[9px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_9%,transparent)] pr-3 pl-2.5 text-[13px] font-medium tabular-nums",
              size === "lg" ? "h-9 rounded-[10px]" : "h-8",
              "pointer-coarse:h-10",
            )}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none -rotate-90">
              <circle cx="8" cy="8" r={R} fill="none" strokeWidth="2" className="stroke-[color-mix(in_srgb,var(--foreground)_14%,transparent)]" />
              <circle
                cx="8"
                cy="8"
                r={R}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - share)}
                className="stroke-[color:var(--su-accent,var(--primary))] transition-[stroke-dashoffset] duration-100 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <span aria-hidden="true">{countdownLabel(seconds)}</span>
          </span>
          <Button ref={cancelRef} variant="secondary" size={btnSize} onClick={() => settled() && cancel()}>
            {cancelLabel}
          </Button>
          <Button variant="ghost" size={btnSize} onClick={() => settled() && void fire()}>
            {sendNowLabel}
          </Button>
        </div>
      ) : (
        <Button
          ref={sendRef}
          size={btnSize}
          disabled={disabled}
          loading={phase === "pending"}
          aria-describedby={note === "failed" ? `${liveId}-error` : undefined}
          icon={phase === "sent" ? <Tick /> : phase === "pending" ? undefined : children === undefined ? <Plane /> : undefined}
          onClick={() => phase !== "pending" && start()}
        >
          {phase === "pending" ? pendingLabel : phase === "sent" ? sentLabel : (children ?? "Send")}
        </Button>
      )}
      <p id={liveId} role="status" className="text-[12px] text-muted-foreground empty:hidden">
        {counting ? (
          <>
            <span className="sr-only">{countdownLabel(Math.round(delay / 1000))}. </span>
            {escapeHint}
          </>
        ) : phase === "sent" ? <span className="sr-only">{sentLabel}</span> : note === "cancelled" ? cancelledText : ""}
      </p>
      {note === "failed" && phase === "idle" && (
        <p id={`${liveId}-error`} role="alert" data-su-m="arrive" className="flex items-start gap-1.5 text-[12px] text-red-600 dark:text-red-400">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-px size-3.5 flex-none">
            <circle cx="8" cy="8" r="6.25" />
            <path d="M8 5v3.5M8 10.9v.1" />
          </svg>
          {failedText}
        </p>
      )}
    </div>
  );
}

export default GraceSend;
