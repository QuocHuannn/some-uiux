"use client";

/**
 * MorphLoader: a small loader drawn with four strokes. Each stroke is a quadratic curve (two ends and a control point,
 * plus a width and an opacity), and every one of those numbers follows its own spring. The shapes are only targets for
 * the springs, so a change of shape bends the strokes from one figure into the next, and a finished request turns
 * them into a tick or an X stroke by stroke, then gives the mark a small pop.
 * There is a frame loop only while something moves: it sleeps once the springs settle on a finished mark, off screen
 * and in a hidden tab. Reduced motion draws one still figure per state and swaps at once.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { SPRING, isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";

export type MorphLoaderShape = "orbit" | "bars" | "arc" | "plus";
export type MorphLoaderStatus = "loading" | "done" | "error";

export interface MorphLoaderProps {
  /** The figure while loading. A new value mid-load reshapes the strokes toward it. Default "arc". */
  shape?: MorphLoaderShape;
  /** "done" bends the strokes into a tick, "error" into an X; "loading" opens them back into the shape. Default "loading". */
  status?: MorphLoaderStatus;
  /** Width and height in px. The drawing sits on a 24-unit grid. Default 20. */
  size?: number;
  /** Stroke width in grid units. Dots and bars scale from it. Default 2. */
  weight?: number;
  /** Paint the check in the success colour and the cross in the danger colour. false keeps the text colour. Default true. */
  colored?: boolean;
  /** What a screen reader hears in each state. Default "Working", "Complete", "Could not finish". */
  labels?: Partial<Record<MorphLoaderStatus, string>>;
  /** Set false inside a control that already reports progress: no status role, no hidden text. Default true. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

const LABELS: Record<MorphLoaderStatus, string> = { loading: "Working", done: "Complete", error: "Could not finish" };

/* Four strokes of eight numbers: start x, y, control x, y, end x, y, width, opacity. */
const STROKES = 4;
const PARAMS = 8;
const COUNT = STROKES * PARAMS;
/** Close to critical: the strokes follow a moving loop closely and a morph lands with a hint of overshoot. */
const FOLLOW: SpringConfig = { stiffness: 560, damping: 40, rest: 0.004 };
/** Gap between strokes when they fold into a mark, in ms. */
const FOLD_STEP = 55;
const C = 12;

const put = (out: number[], i: number, ax: number, ay: number, bx: number, by: number, width: number, alpha: number, cx = (ax + bx) / 2, cy = (ay + by) / 2) => {
  const o = i * PARAMS;
  out[o] = ax;
  out[o + 1] = ay;
  out[o + 2] = cx;
  out[o + 3] = cy;
  out[o + 4] = bx;
  out[o + 5] = by;
  out[o + 6] = width;
  out[o + 7] = alpha;
};

const wave = (x: number) => 0.5 - 0.5 * Math.cos(x);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** One stroke's figure while loading, `t` seconds into the loop. */
function loopStroke(shape: MorphLoaderShape, i: number, t: number, w: number, out: number[]) {
  switch (shape) {
    case "orbit": {
      // Four dots chase one another round a circle, bunching up and spreading out as they go.
      const spread = 0.42 + 0.38 * wave((2 * Math.PI * t) / 2.4);
      const a = (2 * Math.PI * t) / 1.2 - i * spread - Math.PI / 2;
      const x = C + 7.5 * Math.cos(a);
      const y = C + 7.5 * Math.sin(a);
      return put(out, i, x, y, x + 0.001, y, w * (1.75 - i * 0.22), 1 - i * 0.18);
    }
    case "bars": {
      // An equaliser: each bar grows and shrinks a beat after the one before.
      const h = 3 + 10 * wave(2 * Math.PI * (t / 1.05 - i * 0.16));
      const x = 5.25 + i * 4.5;
      return put(out, i, x, C - h / 2, x, C + h / 2, w * 1.15, 1);
    }
    case "arc": {
      // One arc in four pieces: it turns, and stretches from a short tick to most of a circle and back.
      const sweep = Math.PI * (0.3 + 1.15 * wave((2 * Math.PI * t) / 2.2));
      const start = (2 * Math.PI * t) / 1.3 - Math.PI / 2 - sweep * 0.35;
      const r = 8;
      const d = sweep / STROKES;
      const a0 = start + d * i;
      const a1 = a0 + d;
      const mid = (a0 + a1) / 2;
      const k = r / Math.cos(d / 2);
      return put(out, i, C + r * Math.cos(a0), C + r * Math.sin(a0), C + r * Math.cos(a1), C + r * Math.sin(a1), w, 1, C + k * Math.cos(mid), C + k * Math.sin(mid));
    }
    case "plus": {
      // A plus that clicks round in 90° steps; its arms grow and shrink one after another.
      const step = 0.6;
      const turn = (Math.PI / 2) * (Math.floor(t / step) + easeInOut(Math.min(1, (t % step) / (step * 0.55))));
      const a = turn + (i * Math.PI) / 2 - Math.PI / 4;
      const len = 3.5 + 4.25 * wave(2 * Math.PI * (t / 1.2 - i * 0.25));
      return put(out, i, C, C, C + len * Math.cos(a), C + len * Math.sin(a), w * 1.1, 1);
    }
  }
}

/** One stroke of the finished mark. The check is four pieces of two legs; the cross four arms from the centre. */
function markStroke(status: "done" | "error", i: number, w: number, out: number[]) {
  if (status === "done") {
    const p = [
      [5.5, 12.5],
      [7.75, 14.75],
      [10, 17],
      [14.25, 12.25],
      [18.5, 7.5],
    ] as const;
    const a = p[i] ?? p[0];
    const b = p[i + 1] ?? p[4];
    return put(out, i, a[0], a[1], b[0], b[1], w * 1.15, 1);
  }
  const ends = [
    [6.5, 6.5],
    [17.5, 17.5],
    [17.5, 6.5],
    [6.5, 17.5],
  ] as const;
  const e = ends[i] ?? ends[0];
  return put(out, i, C, C, e[0], e[1], w * 1.15, 1);
}

/** A still loading figure for reduced motion: a frame of each loop that reads well at rest. */
const STILL_AT: Record<MorphLoaderShape, number> = { orbit: 0.55, bars: 0.3, arc: 0.6, plus: 0.12 };

function pathOf(p: ArrayLike<number>, i: number) {
  const o = i * PARAMS;
  const f = (n: number | undefined) => (n ?? 0).toFixed(2);
  return `M${f(p[o])} ${f(p[o + 1])}Q${f(p[o + 2])} ${f(p[o + 3])} ${f(p[o + 4])} ${f(p[o + 5])}`;
}

function initialPose(shape: MorphLoaderShape, status: MorphLoaderStatus, w: number, t: number) {
  const out = new Array<number>(COUNT).fill(0);
  for (let i = 0; i < STROKES; i++) {
    if (status === "loading") loopStroke(shape, i, t, w, out);
    else markStroke(status, i, w, out);
  }
  return out;
}

export function MorphLoader({ shape = "arc", status = "loading", size = 20, weight = 2, colored = true, labels, announce = true, className, style }: MorphLoaderProps) {
  const root = useRef<HTMLSpanElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const group = useRef<SVGGElement>(null);
  // The figure the server draws and the first paint shows: the loop at its start, or the finished mark.
  const [first] = useState(() => initialPose(shape, status, weight, 0));
  const live = useRef({ shape, status, weight });
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const springs: SpringState[] = first.map((x) => ({ x, v: 0 }));
    const target = first.slice();
    const shown = first.slice();
    const pop = { x: 1, v: 0 };
    let clock = 0;
    let last = 0;
    let raf = 0;
    let visible = true;
    // A loader that mounts already finished shows its mark whole, with no fold.
    let mark: { status: MorphLoaderStatus; at: number } = { status: live.current.status, at: -Infinity };

    const write = () => {
      springs.forEach((s, k) => (shown[k] = s.x));
      for (let i = 0; i < STROKES; i++) {
        const p = paths.current[i];
        if (!p) continue;
        const o = i * PARAMS;
        p.setAttribute("d", pathOf(shown, i));
        p.setAttribute("stroke-width", Math.max(0, shown[o + 6] ?? 0).toFixed(2));
        p.setAttribute("opacity", Math.min(1, Math.max(0, shown[o + 7] ?? 0)).toFixed(3));
      }
      group.current?.setAttribute("transform", `translate(${C} ${C}) scale(${pop.x.toFixed(4)}) translate(${-C} ${-C})`);
    };

    const still = () => {
      const { shape: s, status: st, weight: w } = live.current;
      const pose = initialPose(s, st, w, STILL_AT[s]);
      pose.forEach((x, k) => {
        springs[k] = { x, v: 0 };
        target[k] = x;
      });
      pop.x = 1;
      pop.v = 0;
      write();
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(64, now - last);
      last = now;
      clock += dt;
      const { shape: s, status: st, weight: w } = live.current;
      if (st !== mark.status) {
        mark = { status: st, at: clock };
        if (st !== "loading") {
          pop.x = 0.8;
          pop.v = 0;
        }
      }
      for (let i = 0; i < STROKES; i++) {
        // Folding into a mark goes one stroke at a time; unfolding back into the loop takes them all at once.
        const folded = st !== "loading" && clock - mark.at >= i * FOLD_STEP;
        if (folded) markStroke(st as "done" | "error", i, w, target);
        else loopStroke(s, i, clock / 1000, w, target);
      }
      let moving = st === "loading";
      for (let k = 0; k < COUNT; k++) {
        const s0 = springs[k] ?? { x: 0, v: 0 };
        const next = stepSpring(s0, target[k] ?? 0, dt, FOLLOW);
        springs[k] = next;
        if (!isSettled(next, target[k] ?? 0, FOLLOW)) moving = true;
      }
      const p = stepSpring(pop, 1, dt, SPRING.pop);
      pop.x = p.x;
      pop.v = p.v;
      if (!isSettled(pop, 1, SPRING.pop)) moving = true;
      if (st !== "loading" && clock - mark.at < STROKES * FOLD_STEP) moving = true;
      write();
      if (moving && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || !visible || document.hidden) return;
      if (prefersReducedMotion()) return still();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    kick.current = start;

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) start();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(el);
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => (motion.matches ? (cancelAnimationFrame(raf), (raf = 0), still()) : start());
    motion.addEventListener("change", onMotion);
    if (prefersReducedMotion()) still();
    else start();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, [first]);

  useEffect(() => {
    live.current = { shape, status, weight };
    kick.current();
  }, [shape, status, weight]);

  const text = { ...LABELS, ...labels }[status];
  const tone = colored ? (status === "done" ? STATE_TEXT.finished : status === "error" ? STATE_TEXT.failed : undefined) : undefined;

  return (
    <span
      ref={root}
      data-slot="morph-loader"
      data-status={status}
      role={announce ? "status" : undefined}
      aria-hidden={announce ? undefined : true}
      className={cn("relative inline-flex flex-none items-center justify-center align-middle transition-colors duration-(--su-dur) ease-(--su-ease-out)", tone, className)}
      style={{ width: size, height: size, ...style }}
    >
      <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className="overflow-visible">
        <g ref={group}>
          {Array.from({ length: STROKES }, (_, i) => (
            <path
              key={i}
              ref={(node) => {
                paths.current[i] = node;
              }}
              d={pathOf(first, i)}
              strokeWidth={first[i * PARAMS + 6]}
              opacity={first[i * PARAMS + 7]}
            />
          ))}
        </g>
      </svg>
      {announce && <span className="sr-only">{text}</span>}
    </span>
  );
}
