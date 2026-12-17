"use client";
/** @registry name="action-button" type="ui" title="Action button" description="One button that morphs through a run: Run, then working with a spinner, then a done check, then back. The width follows the label, the icon crossfades and the check pops; it never swaps for another element. Opt in to a confetti burst from its edges on success, and to a failed label that shows before it goes back." */

/**
 * ActionButton: a Button that runs something and shows how it went, in place. Click and `onAction` runs: the icon turns
 * into a spinner and the label into `workingLabel`, the width easing to the new label; when it resolves the spinner
 * becomes a check that pops (the rare confirm) and the label `doneLabel`; after `doneFor` ms it eases back. A failure
 * (false or a throw) goes straight back. Control it with `state` instead, for a run that lives elsewhere.
 * It stays focusable while working (aria-busy, clicks ignored) and announces each state. Reduced motion: instant.
 *
 * Opt-ins: `celebrate` bursts confetti from points around the button's own outline, outward and up, each time it
 * reaches done (with a small kick of the button; nothing under reduced motion). `failedLabel` shows after a failure
 * for `doneFor` ms instead of going straight back, and is announced.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion, usePlay } from "@/lib/some-uiux/motion";
import { buttonClass, type ButtonSize, type ButtonVariant } from "../button";
import { Spinner } from "../spinner";
import { fireConfetti, type ConfettiShape } from "../confetti/confetti";

export type ActionState = "idle" | "working" | "done";

export interface ActionButtonProps {
  /** The idle label, e.g. "Run". */
  children: ReactNode;
  /** Icon before the idle label (a play glyph for Run). */
  icon?: ReactNode;
  /** Label while working. Default "Working". */
  workingLabel?: ReactNode;
  /** Label once done. Default "Done". */
  doneLabel?: ReactNode;
  /** Runs on click. Return false or throw for a failure: it goes back to idle at once. */
  onAction?: () => unknown;
  /** Controlled state; without it the button follows onAction. */
  state?: ActionState;
  onStateChange?: (state: ActionState) => void;
  /** How long the done state shows before it eases back, ms. Default 1600; 0 keeps it. */
  doneFor?: number;
  /** Burst confetti from the button's edges when it reaches done. `true` uses the kit's confetti colours. */
  celebrate?: boolean | ActionCelebrate;
  /** Label shown after a failure (for `doneFor` ms, or until the next press) instead of going straight back. */
  failedLabel?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

export interface ActionCelebrate {
  /** Piece colours. Default the confetti item's palette. */
  colors?: string[];
  /** Pieces in one burst, spread around the outline. Default 48. */
  pieces?: number;
  /** Shortest gap between two bursts, ms. Default 1000. */
  cooldown?: number;
}

interface OutlinePoint {
  x: number;
  y: number;
  /** Outward normal. */
  nx: number;
  ny: number;
}

/** `n` points evenly spaced along a rounded rectangle's outline (screen px), clockwise from the top edge. */
function outlinePoints(r: DOMRect, radius: number, n: number): OutlinePoint[] {
  const rad = Math.max(0, Math.min(radius, r.width / 2, r.height / 2));
  const w = r.width - 2 * rad;
  const h = r.height - 2 * rad;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const corner = (ax: number, ay: number, a: number): OutlinePoint => ({ x: ax + rad * Math.cos(a), y: ay + rad * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
  const arc = (Math.PI / 2) * rad;
  const segments: [number, (s: number) => OutlinePoint][] = [
    [w, (s) => ({ x: cx - w / 2 + s, y: r.top, nx: 0, ny: -1 })],
    [arc, (s) => corner(cx + w / 2, cy - h / 2, -Math.PI / 2 + s / rad)],
    [h, (s) => ({ x: r.right, y: cy - h / 2 + s, nx: 1, ny: 0 })],
    [arc, (s) => corner(cx + w / 2, cy + h / 2, s / rad)],
    [w, (s) => ({ x: cx + w / 2 - s, y: r.bottom, nx: 0, ny: 1 })],
    [arc, (s) => corner(cx - w / 2, cy + h / 2, Math.PI / 2 + s / rad)],
    [h, (s) => ({ x: r.left, y: cy + h / 2 - s, nx: -1, ny: 0 })],
    [arc, (s) => corner(cx - w / 2, cy - h / 2, Math.PI + s / rad)],
  ];
  const total = segments.reduce((sum, [len]) => sum + len, 0);
  const out: OutlinePoint[] = [];
  for (let i = 0; i < n; i++) {
    let d = ((i + 0.5) / n) * total;
    for (const [len, at] of segments) {
      if (d <= len && len > 0) {
        out.push(at(d));
        break;
      }
      d -= len;
    }
  }
  return out;
}

const SHAPES: ConfettiShape[] = ["strip", "square", "circle"];

/** A burst from around `el`: one small fan per outline point, aimed outward and tipped upward. */
function burstFrom(el: HTMLElement, { colors, pieces = 48 }: ActionCelebrate) {
  const rect = el.getBoundingClientRect();
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const vw = document.documentElement.clientWidth || 1;
  const vh = document.documentElement.clientHeight || 1;
  const points = outlinePoints(rect, radius, 12);
  const each = Math.max(1, Math.round(pieces / points.length));
  for (const p of points) {
    // Outward, with an upward lean so the burst rises before it falls.
    const vx = p.nx;
    const vy = p.ny - 0.9;
    const angle = (Math.atan2(-vy, vx) * 180) / Math.PI;
    void fireConfetti({ origin: { x: p.x / vw, y: p.y / vh }, angle, spread: 46, count: each, velocity: 11, decay: 0.9, gravity: 0.55, ticks: 110, scalar: 0.75, shapes: SHAPES, colors });
  }
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[1.05em]">
    <path d="M3.5 8.5 6.5 11.5 12.5 5" />
  </svg>
);

export function ActionButton({ children, icon, workingLabel = "Working", doneLabel = "Done", onAction, state: stateProp, onStateChange, doneFor = 1600, celebrate, failedLabel, variant = "primary", size = "md", disabled, className, "aria-label": ariaLabel }: ActionButtonProps) {
  const [own, setOwn] = useState<ActionState>("idle");
  const [failed, setFailed] = useState(false);
  const state = stateProp ?? own;
  const set = (s: ActionState) => {
    if (stateProp === undefined) setOwn(s);
    onStateChange?.(s);
  };
  const play = usePlay(state, (prev, next) => (prev === "working" && next === "done" ? "pop" : undefined));
  const button = useRef<HTMLButtonElement>(null);
  // Only a failure with a failedLabel shows; it clears with the next state change.
  const showFailed = failed && failedLabel !== undefined && state === "idle";

  // Done eases back after doneFor; so does a shown failure.
  useEffect(() => {
    if ((state !== "done" && !showFailed) || !doneFor) return;
    const t = window.setTimeout(() => (showFailed ? setFailed(false) : set("idle")), doneFor);
    return () => window.clearTimeout(t);
    // set is stable enough for a timer; it reads the latest props when it fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, doneFor, showFailed]);

  // Reaching done bursts confetti from the outline, at most once per cooldown; never on mount.
  const celebrated = useRef({ state, at: -Infinity });
  useEffect(() => {
    const prev = celebrated.current.state;
    celebrated.current.state = state;
    const el = button.current;
    if (!celebrate || state !== "done" || prev === "done" || !el || prefersReducedMotion()) return;
    const opts = celebrate === true ? {} : celebrate;
    const now = performance.now();
    if (now - celebrated.current.at < (opts.cooldown ?? 1000)) return;
    celebrated.current.at = now;
    burstFrom(el, opts);
    el.animate?.({ transform: ["scale(1)", "scale(1.06)", "scale(1)"] }, { duration: 340, easing: "cubic-bezier(.22,1,.36,1)" });
  }, [state, celebrate]);

  const run = async () => {
    if (state !== "idle" || disabled) return;
    setFailed(false);
    set("working");
    let ok = true;
    try {
      ok = (await onAction?.()) !== false;
    } catch {
      ok = false;
    }
    if (!ok) setFailed(true);
    set(ok ? "done" : "idle");
  };

  // The label slot eases its width to the current label, measured from hidden copies of every label.
  const measure = useRef<Record<ActionState | "failed", HTMLSpanElement | null>>({ idle: null, working: null, done: null, failed: null });
  const [widths, setWidths] = useState<Record<ActionState | "failed", number> | null>(null);
  useLayoutEffect(() => {
    const read = () => {
      const m = measure.current;
      if (!m.idle || !m.working || !m.done) return;
      const next = { idle: m.idle.offsetWidth, working: m.working.offsetWidth, done: m.done.offsetWidth, failed: m.failed?.offsetWidth ?? m.idle.offsetWidth };
      setWidths((w) => (w && w.idle === next.idle && w.working === next.working && w.done === next.done && w.failed === next.failed ? w : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    Object.values(measure.current).forEach((e) => e && ro.observe(e));
    return () => ro.disconnect();
  }, []);

  const shown = showFailed ? "failed" : state;
  const label = state === "working" ? workingLabel : state === "done" ? doneLabel : showFailed ? failedLabel : children;
  const working = state === "working";
  return (
    <button
      ref={button}
      type="button"
      aria-label={ariaLabel}
      aria-busy={working || undefined}
      aria-disabled={working || undefined}
      disabled={disabled}
      data-state={state}
      data-failed={showFailed || undefined}
      onClick={(e) => {
        if (working) return void e.preventDefault();
        if (stateProp === undefined || onAction) void run();
      }}
      className={buttonClass(variant, size, false, cn("relative", working && "cursor-progress", className))}
    >
      <MotionStyle />
      {/* The icon slot: the idle icon, the spinner and the check share one cell and crossfade, so nothing shifts. */}
      <span aria-hidden="true" className="relative grid size-[1.1em] shrink-0 place-items-center">
        <span className={cn("col-start-1 row-start-1 grid place-items-center transition-[opacity,scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", state === "idle" ? "scale-100 opacity-100" : "scale-90 opacity-0")}>{icon}</span>
        <span className={cn("col-start-1 row-start-1 grid place-items-center transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", working ? "opacity-100" : "opacity-0")}>{working && <Spinner className="size-[1.1em]" label="" />}</span>
        <span key={state === "done" ? "done" : "rest"} data-su-m={state === "done" ? play : undefined} className={cn("col-start-1 row-start-1 grid place-items-center", state === "done" ? "opacity-100" : "opacity-0")}>
          <Check />
        </span>
      </span>
      {/* The label slot: its width eases to the current label (one control morphing, named in the motion guard). */}
      <span className="relative inline-grid overflow-hidden whitespace-nowrap transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: widths ? widths[shown] : undefined }}>
        <span key={shown} className="su-m-text col-start-1 row-start-1">
          {label}
        </span>
      </span>
      {/* Hidden copies to measure each label at the button's own type. */}
      <span aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 flex whitespace-nowrap">
        <span ref={(e) => void (measure.current.idle = e)}>{children}</span>
        <span ref={(e) => void (measure.current.working = e)}>{workingLabel}</span>
        <span ref={(e) => void (measure.current.done = e)}>{doneLabel}</span>
        {failedLabel !== undefined && <span ref={(e) => void (measure.current.failed = e)}>{failedLabel}</span>}
      </span>
      <span role="status" className="sr-only">
        {working ? "Working" : state === "done" ? "Done" : showFailed ? (typeof failedLabel === "string" ? failedLabel : "Failed") : ""}
      </span>
    </button>
  );
}

export default ActionButton;
