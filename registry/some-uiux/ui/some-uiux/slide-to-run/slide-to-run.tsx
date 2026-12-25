"use client";
/** @registry name="slide-to-run" type="ui" title="Slide to Run" description="A deliberate commit for a costly agent run: slide the thumb to the end or hold, with solid ink that inverts the words in the same frame, a rubber-band stretch, a release decided by distance and speed, a restrained throw-back, controlled status states and a refusal that shakes back." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Spinner } from "@/components/ui/some-uiux/spinner";

export type SlideToRunMode = "slide" | "hold";
export type SlideToRunTone = "primary" | "danger";
export type SlideToRunVariant = "ink" | "soft";
export type SlideToRunPhase = "idle" | "busy" | "done" | "refused";
export type SlideToRunStatus = "idle" | "working" | "done" | "error";

export interface SlideToRunProps {
  /** The words on the track, e.g. "Slide to send 1,240 emails". Also the thumb's name when it is a string. */
  children: ReactNode;
  /** Runs once the slide or hold commits. Return false or a reason string to refuse; throwing refuses too. A promise keeps the thumb waiting at the end. Optional when status drives the states. */
  onRun?: () => unknown;
  /** Solid high-contrast ink that inverts the words in the same frame as the thumb, or the softer translucent accent tint. */
  variant?: SlideToRunVariant;
  /** Controlled status. Going from working, done or error back to idle glides the thumb home. */
  status?: SlideToRunStatus;
  /** Track labels per state; fall back to busyLabel, doneLabel and the default error copy. */
  labels?: { working?: ReactNode; done?: ReactNode; error?: ReactNode };
  /** Track fraction (0 to 1) needed to commit without a forward flick. */
  threshold?: number;
  /** Drag the thumb, or press and hold anywhere on the track while the thumb moves with the clock. */
  mode?: SlideToRunMode;
  /** How long a hold takes, ms (the hold mode, and Space or Enter always). */
  holdMs?: number;
  /** The track once it ran. */
  doneLabel?: ReactNode;
  /** The track while onRun works. */
  busyLabel?: ReactNode;
  /** High-contrast ink (calm emerald when done), or red for something destructive. */
  tone?: SlideToRunTone;
  /** Takes the label's place once the gesture crosses the threshold. */
  releaseLabel?: ReactNode;
  /** The helper line under the track (also the thumb's description). Defaults to how to use it in the current mode; false omits it. */
  hint?: ReactNode | false;
  /** Name of the thumb when children is not a string. */
  "aria-label"?: string;
  /** Called whenever the phase changes (idle, busy, done, refused). */
  onPhaseChange?: (phase: SlideToRunPhase) => void;
  className?: string;
}

/** Release rules: past the threshold runs, past half runs with a forward flick; under 6px is a tap. */
const FLING_AT = 0.5;
const FLING_SPEED = 600;
/** How far a flick is projected forward (s of travel at the release speed). */
const PROJECT_S = 0.18;
const TAP_PX = 6;
const SPEED_WINDOW = 80;
const SPEED_CAP = 3000;
/** Past the ends the thumb stretches toward the pull, at most this many px. */
const STRETCH_MAX = 7;
/** Commits and resets: soft and settling, no visible bounce. */
const GLIDE = { stiffness: 260, damping: 28 };
/** An early release: thrown home with the hand's speed and one restrained overshoot. */
const THROW = { stiffness: 340, damping: 21 };
const KNOB = 36;
const INSET = 4;

const clockMs = () => performance.now();
const seconds = (ms: number) => `${Number((ms / 1000).toFixed(2))} seconds`;
type Spring = { stiffness: number; damping: number };

/** A spring step (semi-implicit Euler); returns the new position and velocity. */
function springStep(x: number, v: number, to: number, dt: number, s: Spring) {
  const a = -s.stiffness * (x - to) - s.damping * v;
  const nv = v + a * dt;
  return { x: x + nv * dt, v: nv };
}
function readSpeed(samples: { t: number; x: number }[], now: number) {
  const recent = samples.filter((s) => now - s.t <= SPEED_WINDOW);
  if (recent.length < 2) return 0;
  const first = recent[0]!;
  const last = recent[recent.length - 1]!;
  const dt = (last.t - first.t) / 1000;
  if (dt <= 0) return 0;
  const v = (last.x - first.x) / dt;
  return Math.max(-SPEED_CAP, Math.min(SPEED_CAP, v));
}
const STATUS_PHASE: Record<SlideToRunStatus, SlideToRunPhase> = { idle: "idle", working: "busy", done: "done", error: "refused" };

/**
 * A slide (or hold) to commit an agent run that is costly to undo. The thumb follows the hand 1:1 with solid ink right
 * behind it that inverts the words in the same frame, stretches a few px past either end, and the release decides by
 * how far and how fast it went. While onRun works the thumb waits at the end with a spinner; then the track fills into
 * the done state, or shakes and glides home with the refusal's reason. `status` drives the same states from outside.
 */
export function SlideToRun({
  children,
  onRun,
  variant = "ink",
  status,
  labels,
  threshold = 0.86,
  mode = "slide",
  holdMs = 1200,
  doneLabel = "Ran",
  busyLabel = "Running...",
  tone = "primary",
  releaseLabel = "Release to run",
  hint,
  "aria-label": ariaLabel,
  onPhaseChange,
  className,
}: SlideToRunProps) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const inkLabel = useRef<HTMLSpanElement>(null);
  const release = useRef<HTMLSpanElement>(null);
  const softRelease = useRef<HTMLSpanElement>(null);
  const [max, setMax] = useState(0);
  const [inner, setInner] = useState<SlideToRunPhase>("idle");
  const [reason, setReason] = useState<ReactNode>(null);
  const [taps, setTaps] = useState(0);
  const [shakes, setShakes] = useState(0);
  const [grabbing, setGrabbing] = useState(false);
  /** x may run past either end: the paint turns that into a stretch. */
  const pos = useRef({ x: 0, v: 0 });
  const raf = useRef(0);
  const rtl = useRef(false);
  const drag = useRef<{ id: number; startX: number; from: number; moved: number; samples: { t: number; x: number }[] } | null>(null);
  const hold = useRef<{ start: number; from: number; key?: boolean } | null>(null);

  /** A controlled status wins, except while our own onRun is still in flight. */
  const phase: SlideToRunPhase = status && !(inner === "busy" && status === "idle") ? STATUS_PHASE[status] : inner;
  const phaseRef = useRef(phase);
  useLayoutEffect(() => {
    phaseRef.current = phase;
  });

  const setPhaseBoth = useCallback(
    (p: SlideToRunPhase) => {
      setInner(p);
      if (!status) {
        phaseRef.current = p;
        onPhaseChange?.(p);
      }
    },
    [onPhaseChange, status],
  );

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      rtl.current = getComputedStyle(el).direction === "rtl";
      setMax(Math.max(0, el.clientWidth - KNOB - INSET * 2));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      clearTimeout(raf.current);
    },
    [],
  );

  /** Writes the thumb, ink and labels straight to the DOM: a drag never re-renders per frame. */
  const paint = useCallback(() => {
    const { x, v } = pos.current;
    const at = Math.max(0, Math.min(max, x));
    const over = x - at;
    /** The hand pulls against a firm band; a thrown thumb overshooting home shows its overshoot more directly. */
    const stretch = STRETCH_MAX * Math.tanh(over / (STRETCH_MAX * (drag.current ? 6 : 1.5)));
    const p = max > 0 ? at / max : 0;
    const speed = Math.min(1, Math.abs(v) / 2000);
    const sx = 1 + 0.1 * speed + Math.abs(stretch) / KNOB;
    const sy = 1 - 0.06 * speed;
    const dir = rtl.current ? -1 : 1;
    /** The stretch grows toward the pull: pinned at the far side when pulled back past the start. */
    const towardStart = stretch < 0;
    const near = p >= threshold;
    const k = knob.current;
    if (k) {
      k.style.transformOrigin = towardStart !== rtl.current ? "right center" : "left center";
      k.style.transform = `translate3d(${dir * (at + Math.min(0, stretch))}px, 0, 0) scale(${sx}, ${sy})`;
      k.setAttribute("aria-valuenow", String(Math.round(p * 100)));
    }
    const f = fill.current;
    if (f) {
      /** The ink ends at the thumb's far edge; at the end it closes the inset so the track reads full. */
      const cut = Math.max(0, max - at + INSET * (1 - p));
      f.style.clipPath = rtl.current ? `inset(0 0 0 ${cut}px round 9999px)` : `inset(0 ${cut}px 0 0 round 9999px)`;
      f.style.opacity = at > 0.5 || phaseRef.current === "busy" || phaseRef.current === "done" ? "1" : "0";
    }
    if (label.current) label.current.style.opacity = variant === "soft" ? (near ? "0" : String(1 - 0.7 * p)) : "1";
    if (inkLabel.current) inkLabel.current.style.opacity = near ? "0" : "1";
    if (release.current) release.current.style.opacity = near ? "1" : "0";
    if (softRelease.current) softRelease.current.style.opacity = near ? "1" : "0";
  }, [max, threshold, variant]);

  const animate = useCallback(
    (to: number, spring: Spring, then?: () => void) => {
      cancelAnimationFrame(raf.current);
      if (prefersReducedMotion()) {
        pos.current = { x: to, v: 0 };
        paint();
        then?.();
        return;
      }
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        const s = springStep(pos.current.x, pos.current.v, to, dt, spring);
        pos.current.x = s.x;
        pos.current.v = s.v;
        const settled = Math.abs(s.x - to) < 0.4 && Math.abs(s.v) < 8;
        if (settled) pos.current = { x: to, v: 0 };
        paint();
        if (settled) then?.();
        else raf.current = requestAnimationFrame(step);
      };
      raf.current = requestAnimationFrame(step);
    },
    [paint],
  );

  /** The thumb sits where the phase says: at the end while working or done, home otherwise. */
  useLayoutEffect(() => {
    if (drag.current || hold.current) return;
    const target = phase === "busy" || phase === "done" ? max : 0;
    if (Math.abs(pos.current.x - target) < 0.5 || max === 0) {
      pos.current = { x: target, v: 0 };
      paint();
    } else animate(target, GLIDE);
  }, [phase, max, paint, animate]);

  /** Replays the shake on the same track element (a remount would drop the size observer). */
  useEffect(() => {
    const el = track.current;
    if (!el || shakes === 0) return;
    el.removeAttribute("data-su-m");
    void el.offsetWidth;
    el.setAttribute("data-su-m", "shake");
  }, [shakes]);

  const lastStatus = useRef(status);
  useEffect(() => {
    if (status === "error" && lastStatus.current !== "error") setShakes((n) => n + 1);
    if (status && lastStatus.current !== status) onPhaseChange?.(STATUS_PHASE[status]);
    lastStatus.current = status;
  }, [status, onPhaseChange]);

  const commit = useCallback(async () => {
    setPhaseBoth("busy");
    setReason(null);
    let result: unknown;
    try {
      result = await onRun?.();
    } catch (err) {
      result = err instanceof Error && err.message ? err.message : false;
    }
    if (result === false || typeof result === "string") {
      setReason(typeof result === "string" ? result : "It did not run.");
      setPhaseBoth("refused");
      setShakes((n) => n + 1);
      return;
    }
    setPhaseBoth(status ? "idle" : "done");
  }, [onRun, setPhaseBoth, status]);

  const decide = useCallback(
    (v: number) => {
      const x = Math.max(0, Math.min(max, pos.current.x));
      const p = max > 0 ? x / max : 0;
      const projected = max > 0 ? (x + v * PROJECT_S) / max : 0;
      pos.current.v = v;
      if (p >= threshold || (p >= FLING_AT && (v > FLING_SPEED || projected >= threshold))) animate(max, GLIDE, () => void commit());
      else animate(0, THROW);
    },
    [animate, commit, max, threshold],
  );

  const locked = phase === "busy" || phase === "done";

  /* ── Slide ── */
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (locked || e.button !== 0) return;
    if (mode === "hold") return startHold(false, e);
    if (e.target !== knob.current && !knob.current?.contains(e.target as Node)) return;
    e.preventDefault();
    cancelAnimationFrame(raf.current);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const from = Math.max(0, Math.min(max, pos.current.x));
    pos.current.x = from;
    drag.current = { id: e.pointerId, startX: e.clientX, from, moved: 0, samples: [{ t: clockMs(), x: (rtl.current ? -1 : 1) * e.clientX }] };
    setGrabbing(true);
    knob.current?.focus({ preventScroll: true });
    if (phaseRef.current === "refused" && !status) setPhaseBoth("idle");
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = clockMs();
    const dir = rtl.current ? -1 : 1;
    d.samples.push({ t: now, x: dir * e.clientX });
    while (d.samples.length > 2 && now - d.samples[0]!.t > SPEED_WINDOW * 2) d.samples.shift();
    const delta = dir * (e.clientX - d.startX);
    d.moved = Math.max(d.moved, Math.abs(delta));
    pos.current.x = d.from + delta;
    pos.current.v = readSpeed(d.samples, now);
    paint();
  };
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (mode === "hold") return endHold();
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setGrabbing(false);
    if (d.moved < TAP_PX) {
      setTaps((n) => n + 1);
      pos.current.v = 0;
      animate(0, GLIDE);
      return;
    }
    decide(readSpeed(d.samples, clockMs()));
  };

  /* ── Hold (the hold mode, and Space or Enter always) ── */
  const startHold = (key: boolean, e?: PointerEvent<HTMLElement>) => {
    if (locked || hold.current) return;
    e?.preventDefault();
    if (e) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cancelAnimationFrame(raf.current);
    if (phaseRef.current === "refused" && !status) setPhaseBoth("idle");
    const from = Math.max(0, Math.min(max, pos.current.x));
    hold.current = { start: performance.now(), from, key };
    setGrabbing(true);
    const tick = (now: number) => {
      const h = hold.current;
      if (!h) return;
      const t = Math.min(1, (now - h.start) / holdMs);
      pos.current.v = (max / holdMs) * 1000 * 0.2;
      pos.current.x = h.from + (max - h.from) * t;
      paint();
      if (t >= 1) {
        hold.current = null;
        setGrabbing(false);
        pos.current = { x: max, v: 0 };
        paint();
        void commit();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    if (prefersReducedMotion()) {
      raf.current = window.setTimeout(() => tick(performance.now() + holdMs), holdMs) as unknown as number;
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const endHold = () => {
    if (!hold.current) return;
    hold.current = null;
    setGrabbing(false);
    cancelAnimationFrame(raf.current);
    clearTimeout(raf.current);
    pos.current.v = 0;
    animate(0, GLIDE);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "End" && mode === "slide" && !locked) {
      e.preventDefault();
      if (phaseRef.current === "refused" && !status) setPhaseBoth("idle");
      pos.current.v = 0;
      animate(max, GLIDE, () => void commit());
      return;
    }
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!e.repeat) startHold(true);
  };
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    endHold();
  };

  const name = ariaLabel ?? (typeof children === "string" ? children : undefined);
  const defaultHint = mode === "hold" ? `Press and hold for ${seconds(holdMs)}, or hold Space or Enter.` : `Slide to the end to run, or hold Space or Enter for ${seconds(holdMs)}.`;
  const danger = tone === "danger";
  const ink = variant === "ink";
  const done = phase === "done";
  const busy = phase === "busy";
  const failed = phase === "refused";
  const workingText = labels?.working ?? busyLabel;
  const doneText = labels?.done ?? doneLabel;
  const errorText = labels?.error ?? (status === "error" ? "It did not run" : "Did not run · Try again");
  const hintText = hint === false ? null : (hint ?? defaultHint);
  const showReason = failed && reason;
  const lineText = showReason ? <span className="text-red-700 dark:text-red-300">{reason}</span> : hintText;
  const valueText = busy ? (typeof workingText === "string" ? workingText : "Running") : done ? (typeof doneText === "string" ? doneText : "Ran") : failed ? (typeof errorText === "string" ? errorText : "Did not run") : undefined;
  const textCls = "pointer-events-none absolute inset-0 flex items-center justify-center px-12 text-[13.5px] font-medium";

  /** The ink colour behind the thumb, per variant, tone and phase. */
  const fillCls = ink
    ? done
      ? danger
        ? "bg-red-700 text-white dark:bg-red-600"
        : "bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950"
      : danger
        ? "bg-red-600 text-white"
        : "bg-foreground text-background"
    : done
      ? "bg-emerald-500/14 text-emerald-800 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-emerald-500)_30%,transparent)] dark:text-emerald-300"
      : danger
        ? "bg-red-500/30 text-foreground"
        : "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_30%,transparent)] text-foreground";

  const knobCls = failed
    ? "bg-red-600 text-white shadow-sm"
    : ink
      ? cn(
          "bg-background",
          done ? "text-emerald-700 dark:text-emerald-400" : danger ? "text-red-600 dark:text-red-400" : "text-foreground",
          danger
            ? "shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_color-mix(in_srgb,var(--color-red-500)_26%,transparent)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45),0_0_0_1px_color-mix(in_srgb,var(--color-red-500)_32%,transparent)]"
            : "shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45),0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)]",
        )
      : cn(
          "shadow-sm",
          done ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950" : danger ? "bg-red-600 text-white" : "bg-[var(--su-accent,var(--primary))] text-[var(--primary-foreground)]",
        );

  return (
    <div className={cn("flex w-full max-w-[420px] flex-col gap-1.5", className)}>
      <MotionStyle />
      <div
        ref={track}
        data-phase={phase}
        data-variant={variant}
        className={cn(
          "relative h-11 touch-none rounded-full select-none [-webkit-touch-callout:none] [-webkit-user-select:none] transition-[background-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          failed
            ? "bg-red-50 shadow-[inset_0_0_0_1px_var(--color-red-300)] dark:bg-red-950/40 dark:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-red-500)_40%,transparent)]"
            : "bg-muted/45 shadow-[inset_0_0_0_1px_var(--border)] dark:bg-muted/60",
          mode === "hold" && !locked && "cursor-pointer",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) onPointerUp(e);
        }}
      >
        <span ref={label} aria-hidden className={cn(textCls, failed ? "text-red-700 dark:text-red-300" : "text-muted-foreground", locked && "invisible")}>
          <span className={cn("truncate", failed && "su-m-text")}>{failed ? errorText : children}</span>
        </span>
        <div
          ref={fill}
          aria-hidden
          data-slot="ink-fill"
          className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", fillCls)}
          style={{ clipPath: `inset(0 100% 0 0 round 9999px)`, opacity: 0 }}
        >
          {busy ? (
            <span key="busy" className={textCls}>
              <span className="truncate">{workingText}</span>
            </span>
          ) : done ? (
            <span key="done" className={textCls}>
              <span className="su-m-text truncate">{doneText}</span>
            </span>
          ) : ink && !failed ? (
            <>
              <span key="ink" ref={inkLabel} className={textCls}>
                <span className="truncate">{children}</span>
              </span>
              <span ref={release} className={cn(textCls, "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)")} style={{ opacity: 0 }}>
                <span className="truncate">{releaseLabel}</span>
              </span>
            </>
          ) : null}
        </div>
        {!ink && !locked && !failed && (
          <span ref={softRelease} aria-hidden className={cn(textCls, "text-foreground transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)")} style={{ opacity: 0 }}>
            <span className="truncate">{releaseLabel}</span>
          </span>
        )}
        <button
          ref={knob}
          type="button"
          role="slider"
          aria-label={name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-valuetext={valueText}
          aria-disabled={locked || undefined}
          aria-describedby={lineText ? `${id}-hint` : undefined}
          data-su-handle=""
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={endHold}
          className={cn(
            "absolute start-1 top-1 z-10 grid size-9 touch-none place-items-center rounded-full select-none [-webkit-touch-callout:none] [-webkit-user-select:none] will-change-transform",
            "before:absolute before:-inset-1.5 before:rounded-full pointer-coarse:before:-inset-2.5",
            "transition-[background-color,color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
            !locked && mode === "slide" && (grabbing ? "cursor-grabbing" : "cursor-grab"),
            knobCls,
            focusRing,
          )}
          style={{ transformOrigin: "left center", transform: "translate3d(0px, 0, 0) scale(1, 1)" }}
        >
          {busy ? (
            <Spinner />
          ) : done ? (
            <span data-su-m="draw" className="grid place-items-center">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
                <path className="su-m-stroke" pathLength={1} d="M3.5 8.5l3 3 6-7" />
              </svg>
            </span>
          ) : failed ? (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-3.5">
              <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 rtl:-scale-x-100">
              <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" />
            </svg>
          )}
        </button>
      </div>
      {lineText ? (
        <span key={`hint-${taps}`} className={cn("self-start px-0.5 text-[12px] text-muted-foreground", taps > 0 && "su-m-flash")}>
          <span id={`${id}-hint`} className={cn(locked && "invisible")}>
            {lineText}
          </span>
        </span>
      ) : null}
    </div>
  );
}

export default SlideToRun;
