"use client";
/**
 * Dot Morph Status. A small pill that says what an assistant is doing. Its mark is one set of nine dots that
 * re-forms for every phase: three resting dots when ready, a grid that ripples while thinking, a lit dot chasing round
 * the square while working, two bars (a pause) while it waits for you, a cross on failure and a tick when done. On a
 * change the dots first pull into one bead, then spring out into the next figure, while the label crossfades and the
 * pill glides to the new width. A change mid-flight turns every dot from where it is, at its current speed.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";

export type DotMorphPhase = "idle" | "thinking" | "working" | "waiting" | "failed" | "done";
export type DotMorphSize = "sm" | "md" | "lg";
export type DotMorphVariant = "raised" | "flat";
export type DotMorphTempo = "calm" | "normal" | "brisk";

export interface DotMorphStatusProps {
  /** The phase to show. Changing it plays the morph. */
  status: DotMorphPhase;
  /** Replaces the label of the current phase, e.g. "Reading 4 files". */
  label?: string;
  /** Your own words per phase, e.g. `{ waiting: "Approve the refund?" }`. `label` wins over this. */
  labels?: Partial<Record<DotMorphPhase, string>>;
  /** A short muted note after the label in tabular figures, such as "0:14" or "3 of 8". Not announced on its own. */
  detail?: string;
  /** 24, 32 or 40px high. Default "md". */
  size?: DotMorphSize;
  /** "raised": a card pill with a hairline and a soft shadow. "flat": a muted pill for toolbars. Default "raised". */
  variant?: DotMorphVariant;
  /** Which side the dots sit on. Default "start". */
  side?: "start" | "end";
  /** How fast the live figures move (thinking, working, waiting). Default "normal". */
  tempo?: DotMorphTempo;
  /** Length of the bead beat between two figures, in ms (0–300). 0 morphs straight across. Default 150. */
  gather?: number;
  /** Shows a Try again button in the pill while the status is "failed". */
  onRetry?: () => void;
  /** Text of that button. Default "Try again". */
  retryLabel?: string;
  /** Anything else for the trailing end of the pill, e.g. a small Approve button while waiting. */
  action?: ReactNode;
  /** Reads each new phase out in a polite status region. Turn it off when the same status shows in more than one
   *  place, or something else already says it, so a change is heard once. Default true. */
  announce?: boolean;
  className?: string;
}

const DEFAULT_LABELS: Record<DotMorphPhase, string> = {
  idle: "Ready",
  thinking: "Thinking",
  working: "Working",
  waiting: "Needs you",
  failed: "Failed",
  done: "Done",
};

// Text and dot colours follow lib/some-uiux/status.ts (busy, blocked, failed, finished).
const TONE: Record<DotMorphPhase, string> = {
  idle: "text-muted-foreground",
  thinking: "text-indigo-600 dark:text-indigo-400",
  working: "text-indigo-600 dark:text-indigo-400",
  waiting: "text-amber-700 dark:text-amber-400",
  failed: "text-red-600 dark:text-red-400",
  done: "text-emerald-700 dark:text-emerald-400",
};

const SIZE: Record<DotMorphSize, { h: string; gap: string; text: string; box: number; pad: string; retry: string }> = {
  sm: { h: "h-6", gap: "gap-1.5", text: "text-[12px]", box: 12, pad: "px-2.5", retry: "h-[18px] px-1.5 text-[11.5px]" },
  md: { h: "h-8", gap: "gap-2", text: "text-[13px]", box: 14, pad: "px-3", retry: "h-6 px-2 text-[12px]" },
  lg: { h: "h-10", gap: "gap-2.5", text: "text-[14px]", box: 18, pad: "px-4", retry: "h-7 px-2.5 text-[13px]" },
};

const TEMPO: Record<DotMorphTempo, number> = { calm: 0.7, normal: 1, brisk: 1.4 };

/* ── Figures ─────────────────────────────────────────────────────────────────────────────────────────────────────────
   Nine dots in a square from -1 to 1 (one grid step is 1). Each dot: position, radius (in grid steps) and opacity.
   Figures that need fewer dots park the rest, invisible, on a dot that shows, so they leave from a real place. */

interface Dot {
  x: number;
  y: number;
  r: number;
  o: number;
}
const d = (x: number, y: number, r = 0.3, o = 1): Dot => ({ x, y, r, o });
const GRID = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => d(x, y)));
// The square's rim, clockwise from the top left, for the working chase.
const RIM: [number, number][] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
];
// A tick sampled evenly along its two strokes.
const TICK: [number, number][] = [
  [-1, 0],
  [-0.49, 0.49],
  [0, 0.28],
  [0.5, -0.23],
  [1, -0.75],
];

const FIGURE: Record<DotMorphPhase, Dot[]> = {
  idle: [d(-0.8, 0, 0.24), d(0, 0, 0.24), d(0.8, 0, 0.24), ...Array.from({ length: 6 }, (_, i) => d([-0.8, 0, 0.8][i % 3] ?? 0, 0, 0.24, 0))],
  thinking: GRID,
  working: [...RIM.map(([x, y]) => d(x, y, 0.28)), d(0, 0, 0.12, 0)],
  waiting: [d(-0.5, -1, 0.29), d(-0.5, 0, 0.29), d(-0.5, 1, 0.29), d(0.5, -1, 0.29), d(0.5, 0, 0.29), d(0.5, 1, 0.29), d(-0.5, 0, 0.29, 0), d(0.5, 0, 0.29, 0), d(0, 0, 0.2, 0)],
  failed: [d(-1, -1, 0.34), d(1, -1, 0.34), d(0, 0, 0.34), d(-1, 1, 0.34), d(1, 1, 0.34), ...Array.from({ length: 4 }, () => d(0, 0, 0.34, 0))],
  done: [...TICK.map(([x, y]) => d(x, y, 0.31)), ...Array.from({ length: 4 }, () => d(-0.49, 0.49, 0.31, 0))],
};
const BEAD: Dot[] = Array.from({ length: 9 }, () => d(0, 0, 0.46));
const LIVE: Record<DotMorphPhase, boolean> = { idle: false, thinking: true, working: true, waiting: true, failed: false, done: false };

// The bead beat pulls in on a stiff, nearly critical spring; the figure blooms out with a touch of overshoot.
const PULL: SpringConfig = { stiffness: 900, damping: 58, rest: 0.002 };
const BLOOM: SpringConfig = { stiffness: 420, damping: 28, rest: 0.002 };
const WIDTH: SpringConfig = { stiffness: 380, damping: 34, rest: 0.3 };

/** Live motion layered over a settled figure: a scale and an opacity per dot at time `t` (seconds). */
function liveAt(phase: DotMorphPhase, i: number, t: number): [number, number] {
  if (phase === "thinking") {
    // A ripple that runs corner to corner across the grid.
    const diag = (i % 3) + Math.floor(i / 3);
    const w = 0.5 + 0.5 * Math.sin(t * 5.2 - diag * 0.95);
    return [0.72 + 0.34 * w, 0.4 + 0.6 * w];
  }
  if (phase === "working") {
    if (i === 8) return [1, 1];
    // A lit head chasing round the rim with a fading tail behind it.
    const head = (t * 9) % 8;
    const back = (head - i + 8) % 8;
    const glow = Math.exp(-back * 0.75);
    return [0.78 + 0.3 * glow, 0.22 + 0.78 * glow];
  }
  if (phase === "waiting") {
    const w = 0.5 + 0.5 * Math.sin(t * 2.6);
    return [0.94 + 0.08 * w, 0.62 + 0.38 * w];
  }
  return [1, 1];
}

interface Channel {
  x: number;
  v: number;
}

/** The nine dots: springs per channel, one frame loop that sleeps once a still figure settles. */
function useDots(phase: DotMorphPhase, gatherMs: number, tempo: number, box: number) {
  const svg = useRef<SVGSVGElement>(null);
  const state = useRef<{ ch: Channel[][]; target: Dot[]; cfg: SpringConfig; phase: DotMorphPhase; live: number; t: number; raf: number; last: number; timer: number; visible: boolean; shown: boolean; tempo: number; box: number }>(null);
  state.current ??= {
    ch: FIGURE[phase].map((p) => [p.x, p.y, p.r, p.o].map((x) => ({ x, v: 0 }))),
    target: FIGURE[phase],
    cfg: BLOOM,
    phase,
    live: LIVE[phase] ? 1 : 0,
    t: 0,
    raf: 0,
    last: 0,
    timer: 0,
    visible: true,
    shown: true,
    tempo,
    box,
  };

  const paint = () => {
    const s = state.current;
    const el = svg.current;
    if (!s || !el) return;
    const circles = el.children;
    const box = s.box;
    const unit = box / 3;
    for (let i = 0; i < 9; i++) {
      const c = circles[i] as SVGCircleElement | undefined;
      const ch = s.ch[i];
      if (!c || !ch) continue;
      const [ks, ko] = s.live > 0 ? liveAt(s.phase, i, s.t) : [1, 1];
      const k = 1 + (ks - 1) * s.live;
      const o = 1 + (ko - 1) * s.live;
      c.setAttribute("cx", (box / 2 + (ch[0]?.x ?? 0) * unit).toFixed(2));
      c.setAttribute("cy", (box / 2 + (ch[1]?.x ?? 0) * unit).toFixed(2));
      c.setAttribute("r", Math.max(0, (ch[2]?.x ?? 0) * unit * k).toFixed(2));
      c.setAttribute("opacity", Math.min(1, Math.max(0, (ch[3]?.x ?? 0) * o)).toFixed(3));
    }
  };

  const settled = () => {
    const s = state.current;
    if (!s) return true;
    const rest = s.cfg.rest ?? 0.002;
    return s.ch.every((dot, i) => {
      const t = s.target[i];
      if (!t) return true;
      const goal = [t.x, t.y, t.r, t.o];
      return dot.every((c, k) => Math.abs(c.x - (goal[k] ?? 0)) < rest && Math.abs(c.v) < rest * 10);
    });
  };

  const frame = (now: number) => {
    const s = state.current;
    if (!s) return;
    // Capped step: a tab that comes back after a while does not jump the figure.
    const dt = Math.min(64, now - s.last);
    s.last = now;
    s.t += (dt / 1000) * s.tempo;
    for (let i = 0; i < 9; i++) {
      const t = s.target[i];
      const dot = s.ch[i];
      if (!t || !dot) continue;
      const goal = [t.x, t.y, t.r, t.o];
      for (let k = 0; k < 4; k++) {
        const c = dot[k];
        if (!c) continue;
        const n = stepSpring(c, goal[k] ?? 0, dt, s.cfg);
        c.x = n.x;
        c.v = n.v;
      }
    }
    const liveGoal = LIVE[s.phase] && s.target !== BEAD && !prefersReducedMotion() ? 1 : 0;
    s.live += (liveGoal - s.live) * Math.min(1, dt / 140);
    if (Math.abs(liveGoal - s.live) < 0.01) s.live = liveGoal;
    paint();
    const still = settled() && s.live === liveGoal && liveGoal === 0;
    if (still || !s.visible || !s.shown) {
      s.raf = 0;
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    const s = state.current;
    if (!s || s.raf || !s.visible || !s.shown) return;
    s.last = performance.now();
    s.raf = requestAnimationFrame(frame);
  };

  // A phase change: bead beat, then the new figure. Interrupting keeps every dot's speed.
  useEffect(() => {
    const s = state.current;
    if (!s || s.phase === phase) return;
    window.clearTimeout(s.timer);
    s.phase = phase;
    if (prefersReducedMotion()) {
      s.target = FIGURE[phase];
      s.ch = FIGURE[phase].map((p) => [p.x, p.y, p.r, p.o].map((x) => ({ x, v: 0 })));
      s.live = 0;
      paint();
      return;
    }
    const bloom = () => {
      s.target = FIGURE[phase];
      s.cfg = BLOOM;
      wake();
    };
    if (gatherMs > 0) {
      s.target = BEAD;
      s.cfg = PULL;
      s.timer = window.setTimeout(bloom, gatherMs);
      wake();
    } else bloom();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live figures rest off screen and in a hidden tab.
  useEffect(() => {
    const s = state.current;
    const el = svg.current;
    if (!s || !el) return;
    const onVis = () => {
      s.shown = document.visibilityState !== "hidden";
      wake();
    };
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
      s.visible = entries.some((e) => e.isIntersecting);
      wake();
    }) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", onVis);
    onVis();
    if (prefersReducedMotion()) s.live = 0;
    paint();
    wake();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(s.raf);
      window.clearTimeout(s.timer);
      s.raf = 0;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reduced motion: a still figure (no ripple, chase or breath).
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      const s = state.current;
      if (!s) return;
      if (mq.matches) {
        s.live = 0;
        paint();
      } else wake();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The running loop reads tempo and size from the ref, so a change applies on the next frame; a new size moves the
  // dots at once.
  useLayoutEffect(() => {
    const s = state.current;
    if (!s) return;
    s.tempo = tempo;
    s.box = box;
    paint();
  });

  return svg;
}

/** The label layers: the current one in flow, the previous one fading out on top of it. */
interface Face {
  key: number;
  text: string;
  detail?: string;
}

export function DotMorphStatus({
  status,
  label,
  labels,
  detail,
  size = "md",
  variant = "raised",
  side = "start",
  tempo = "normal",
  gather = 150,
  onRetry,
  retryLabel = "Try again",
  action,
  announce = true,
  className,
}: DotMorphStatusProps) {
  const sz = SIZE[size];
  const text = label ?? labels?.[status] ?? DEFAULT_LABELS[status];
  const gatherMs = Math.min(300, Math.max(0, gather));
  const svg = useDots(status, gatherMs, TEMPO[tempo], sz.box);
  // The dots are written by the frame loop; React only paints the first figure, so a re-render never snaps them.
  const [firstFigure] = useState(() => FIGURE[status]);

  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const focusInside = useRef(false);
  const measure = useRef<() => void>(() => {});

  // Crossfade: when the words change, the old face stays a moment on top while it fades out.
  const [face, setFace] = useState<Face>({ key: 0, text, detail });
  const [leaving, setLeaving] = useState<Face | null>(null);
  if (face.text !== text) {
    setLeaving(face);
    setFace({ key: face.key + 1, text, detail });
  } else if (face.detail !== detail) setFace({ ...face, detail });
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setLeaving(null), 200);
    return () => window.clearTimeout(t);
  }, [leaving]);

  // What screen readers hear: the phase and its words, once per change (not every tick of `detail`).
  const [said, setSaid] = useState("");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaid(detail ? `${text}, ${detail}` : text);
  }, [text, status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Width: the pill follows its content's natural width on a spring, never wider than its parent.
  useLayoutEffect(() => {
    const r = root.current;
    const i = inner.current;
    if (!r || !i) return;
    // The root's own border is outside the content box (border-box sizing).
    const border = r.offsetWidth - r.clientWidth;
    const spring = createSpring(i.offsetWidth + border, { config: WIDTH, onUpdate: (w) => (r.style.width = `${w}px`) });
    r.style.width = `${i.offsetWidth + border}px`;
    const fit = () => {
      const parent = r.parentElement;
      if (parent) i.style.maxWidth = `${Math.max(0, parent.clientWidth - border)}px`;
    };
    fit();
    measure.current = () => spring.set(i.offsetWidth + border);
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        if (e.target === i) measure.current();
        else fit();
      }
    });
    ro.observe(i, { box: "border-box" });
    if (r.parentElement) ro.observe(r.parentElement);
    return () => {
      ro.disconnect();
      spring.stop();
      measure.current = () => {};
    };
  }, []);
  // Every render that may change the words or the trailing button measures again, so the pill never keeps a width
  // from an in-between layout (the observer alone can miss a change that undoes itself within one frame).
  useLayoutEffect(() => measure.current());

  // A focused Try again or action that goes away with the phase hands focus to the pill itself.
  useLayoutEffect(() => {
    const r = root.current;
    if (!r || !focusInside.current) return;
    const a = document.activeElement;
    if (!a || a === document.body || !r.contains(a)) r.focus({ preventScroll: true });
  }, [status, onRetry, action]);

  const showRetry = status === "failed" && onRetry;
  const mark = (
    <svg ref={svg} aria-hidden="true" width={sz.box} height={sz.box} viewBox={`0 0 ${sz.box} ${sz.box}`} className="flex-none overflow-visible" fill="currentColor">
      {firstFigure.map((p, i) => (
        <circle key={i} cx={sz.box / 2 + (p.x * sz.box) / 3} cy={sz.box / 2 + (p.y * sz.box) / 3} r={(p.r * sz.box) / 3} opacity={p.o} />
      ))}
    </svg>
  );
  const faceContent = (f: Face) => (
    <>
      <span className="truncate">{f.text}</span>
      {f.detail && <span className="flex-none font-normal text-muted-foreground tabular-nums">{f.detail}</span>}
    </>
  );

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-status={status}
      onFocusCapture={() => (focusInside.current = true)}
      onBlurCapture={(e) => {
        if (e.relatedTarget) {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) focusInside.current = false;
          return;
        }
        // Focus went nowhere: a click outside (the control is still there) clears the flag; a control that just
        // unmounted keeps it, so the layout effect below can hand focus to the pill.
        const left = e.target;
        queueMicrotask(() => {
          if (left.isConnected) focusInside.current = false;
        });
      }}
      className={cn(
        "relative inline-flex max-w-full overflow-hidden rounded-full align-middle outline-none select-none",
        focusRing,
        variant === "raised" ? "border bg-card shadow-xs dark:shadow-none" : "bg-muted",
        sz.h,
        className,
      )}
    >
      <div ref={inner} className={cn("flex h-full w-max flex-none items-center", sz.gap, sz.pad, (showRetry || action) && "pr-1")}>
        <span className={cn("contents transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)", TONE[status])}>{side === "start" && mark}</span>
        <span className={cn("relative flex min-w-0 font-medium", sz.text, status === "idle" ? "text-foreground" : TONE[status])}>
          <span key={face.key} className="flex min-w-0 items-baseline gap-1.5 motion-safe:animate-[su-dot-morph-in_180ms_var(--su-ease-out)_both]">
            {faceContent(face)}
          </span>
          {leaving && (
            <span key={`out-${leaving.key}`} aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex items-baseline gap-1.5 whitespace-nowrap animate-[su-dot-morph-out_120ms_var(--su-ease-out)_both] motion-reduce:hidden">
              {faceContent(leaving)}
            </span>
          )}
        </span>
        {showRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={cn(
              "flex-none rounded-full bg-foreground/[0.06] font-medium text-foreground outline-none transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out)",
              "hover:bg-foreground/[0.1] active:scale-[0.96] focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:active:scale-100",
              sz.retry,
            )}
          >
            {retryLabel}
          </button>
        )}
        {action && <span className="flex flex-none items-center">{action}</span>}
        <span className={cn("contents transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)", TONE[status])}>{side === "end" && mark}</span>
      </div>
      {announce && (
        <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {said}
        </span>
      )}
    </div>
  );
}

export default DotMorphStatus;
