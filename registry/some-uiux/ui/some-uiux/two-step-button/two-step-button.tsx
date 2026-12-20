"use client";
/** @registry name="two-step-button" type="ui" title="Two-Step Button" description="An inline “are you sure?” with no dialog and no layout shift: the first press arms the button, which turns solid red with a draining timer bar; a second press in that window confirms. It disarms on timeout, Escape, leaving the button or hiding the tab, ignores a second press that lands too soon (a double click or a held Enter), and keeps one width through every state so the second press lands where the first did." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/two-step-button/two-step-button.tsx @51b9077. */

/**
 * TwoStepButton: for a destructive action in a tight spot (a table row, a toolbar, a card footer) where a dialog or a
 * growing card would be too much. Press once: the button arms, its label becomes the question and a bar along its
 * bottom edge drains over `timeout`. Press again inside the window: `onConfirm` runs (a promise shows a spinner), then a
 * check and `doneLabel`, or `failedLabel` if it threw. Otherwise it quietly returns to rest and says so.
 *
 * It is one button from start to end, so focus never moves and nothing beside it shifts: every label sits in one grid
 * cell. Busy and done are aria-disabled, not disabled, so a keyboard user keeps their place. A press within `guard` ms
 * of arming is ignored, so a double click, a double tap or a held Enter can never arm and confirm in one motion.
 *
 * Changes from the source: the kit Button look (soft red at rest, solid when armed), the bar drawn with WAAPI from a
 * deadline (the source chained a CSS transition two frames late), disarm when the tab is hidden, a failed state and
 * spoken outcomes (timed out, done, failed), no always-on caption chip, and reduced motion: a still bar, same timing.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { buttonClass } from "../button";
import { Spinner } from "../spinner";

export type TwoStepPhase = "idle" | "armed" | "pending" | "done" | "failed";

export interface TwoStepButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children"> {
  /** The resting label, e.g. "Delete branch". */
  children: ReactNode;
  /** Runs on the confirming press. Return a promise to show a spinner; throw (or reject) to show `failedLabel`. */
  onConfirm: () => unknown;
  /** How long it stays armed, ms. Default 3000. */
  timeout?: number;
  /** A second press sooner than this after arming is ignored, ms. Default 350. */
  guard?: number;
  /** Look at rest. Armed is always solid red. Default "destructive". */
  variant?: "destructive" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  /** Icon before the resting label. */
  icon?: ReactNode;
  /** Label while armed. Default "Press again to confirm". */
  armedLabel?: ReactNode;
  /** Read out when it arms. */
  armedHint?: string;
  pendingLabel?: ReactNode;
  doneLabel?: ReactNode;
  failedLabel?: ReactNode;
  /** Read out when it disarms without confirming. */
  disarmedText?: string;
  /** ms before done or failed return to rest; 0 keeps them. Default 1800. */
  resetAfter?: number;
  /** Called with each phase change. */
  onPhaseChange?: (phase: TwoStepPhase) => void;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Armed is the primary chip recoloured through its accent variables (no competing utility classes): white on red-600 is
 * 4.8:1 in both themes. Tailwind only emits `--color-red-600` when some class uses it, so the value is spelled out as
 * the fallback: without it an app that has no red-600 class would arm in the primary colour.
 */
const ARMED_STYLE = { "--su-accent": "var(--color-red-600, oklch(57.7% 0.245 27.325))", "--su-accent-foreground": "#fff" } as CSSProperties;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-su-m="draw" className="size-[1.05em] flex-none">
    <path className="su-m-stroke" pathLength={1} d="M3.5 8.5 6.5 11.5 12.5 5" />
  </svg>
);
const Alert = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-[1.05em] flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);

export function TwoStepButton({
  children,
  onConfirm,
  timeout = 3000,
  guard = 350,
  variant = "destructive",
  size = "md",
  icon,
  armedLabel = "Press again to confirm",
  armedHint = "Press again to confirm, or Escape to cancel.",
  pendingLabel = "Working…",
  doneLabel = "Done",
  failedLabel = "Didn’t work",
  disarmedText = "Cancelled. Nothing happened.",
  resetAfter = 1800,
  onPhaseChange,
  disabled,
  className,
  onBlur,
  onKeyDown,
  ref,
  ...rest
}: TwoStepButtonProps) {
  const [phase, setPhaseState] = useState<TwoStepPhase>("idle");
  const [spoken, setSpoken] = useState("");
  const phaseRef = useRef<TwoStepPhase>("idle");
  const armedAt = useRef(0);
  const barRef = useRef<HTMLSpanElement>(null);
  const latest = useRef({ onConfirm, onPhaseChange });
  useLayoutEffect(() => {
    latest.current = { onConfirm, onPhaseChange };
  });

  const setPhase = useCallback((next: TwoStepPhase) => {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhaseState(next);
    latest.current.onPhaseChange?.(next);
  }, []);

  const disarm = useCallback(() => {
    if (phaseRef.current !== "armed") return;
    setPhase("idle");
    setSpoken(disarmedText);
  }, [disarmedText, setPhase]);

  // Armed: one deadline for the timeout and the bar; hiding the tab disarms (you cannot see what you are confirming).
  useEffect(() => {
    if (phase !== "armed") return;
    const left = Math.max(0, armedAt.current + timeout - performance.now());
    const t = window.setTimeout(disarm, left);
    const anim = prefersReducedMotion()
      ? undefined
      : barRef.current?.animate([{ transform: `scaleX(${left / timeout})` }, { transform: "scaleX(0)" }], { duration: left, easing: "linear", fill: "forwards" });
    const onHide = () => document.hidden && disarm();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearTimeout(t);
      anim?.cancel();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [phase, timeout, disarm]);

  useEffect(() => {
    if ((phase !== "done" && phase !== "failed") || resetAfter <= 0) return;
    const t = window.setTimeout(() => setPhase("idle"), resetAfter);
    return () => window.clearTimeout(t);
  }, [phase, resetAfter, setPhase]);

  const press = async () => {
    const now = performance.now();
    if (disabled) return;
    // A failure leaves the button ready: the next press arms again rather than doing nothing until the reset.
    if (phaseRef.current === "idle" || phaseRef.current === "failed") {
      armedAt.current = now;
      setPhase("armed");
      setSpoken(armedHint);
      return;
    }
    if (phaseRef.current !== "armed" || now - armedAt.current < guard) return;
    setPhase("pending");
    setSpoken("");
    try {
      await latest.current.onConfirm();
      if ((phaseRef.current as TwoStepPhase) !== "pending") return;
      setPhase("done");
      setSpoken(typeof doneLabel === "string" ? doneLabel : "Done");
    } catch {
      if ((phaseRef.current as TwoStepPhase) !== "pending") return;
      setPhase("failed");
      setSpoken(typeof failedLabel === "string" ? failedLabel : "Didn’t work");
    }
  };

  const armed = phase === "armed";
  const locked = phase === "pending" || phase === "done";
  const faces: [TwoStepPhase, ReactNode][] = [
    ["idle", (
      <>
        {icon && <span aria-hidden="true" className="contents">{icon}</span>}
        {children}
      </>
    )],
    ["armed", armedLabel],
    ["pending", (
      <>
        <Spinner className="size-[1.1em]" label="" />
        {pendingLabel}
      </>
    )],
    ["done", (
      <>
        {phase === "done" && <Check />}
        {doneLabel}
      </>
    )],
    ["failed", (
      <>
        <Alert />
        {failedLabel}
      </>
    )],
  ];

  return (
    <>
      <MotionStyle />
      <button
        ref={ref}
        type="button"
        data-slot="two-step-button"
        data-state={phase}
        disabled={disabled}
        aria-disabled={locked || undefined}
        aria-busy={phase === "pending" || undefined}
        onClick={() => void press()}
        onBlur={(event) => {
          disarm();
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && phaseRef.current === "armed") {
            event.preventDefault();
            disarm();
          }
          // A held Enter clicks on every repeat; only the first press counts.
          if (event.key === "Enter" && event.repeat) event.preventDefault();
          onKeyDown?.(event);
        }}
        className={cn(buttonClass(armed ? "primary" : variant, size, false), "relative select-none", locked && "cursor-default", phase === "pending" && "cursor-progress", className)}
        {...rest}
        style={armed ? { ...rest.style, ...ARMED_STYLE } : rest.style}
      >
        {/* Every face in one grid cell: the button is as wide as the longest and never shifts. */}
        <span className="grid">
          {faces.map(([key, face]) => (
            <span key={key} aria-hidden={phase !== key || undefined} className={cn("col-start-1 row-start-1 inline-flex items-center justify-center", size === "sm" ? "gap-1.5" : "gap-2", phase !== key && "invisible")}>
              {face}
            </span>
          ))}
        </span>
        <span
          ref={barRef}
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-white/75", !armed && "opacity-0")}
        />
      </button>
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </>
  );
}

export default TwoStepButton;
