"use client";
/** @registry name="dot-matrix-loader" type="ui" title="Dot Matrix Loader" description="A square of 7 by 7 dots that loads with character: six patterns play while the size of the work is unknown, the same grid fills in its own order once progress comes in, and the end is drawn in dots as a check or a cross. It keeps one size through every state, so nothing around it moves." */

/**
 * DotMatrixLoader: 49 SVG circles; one frame loop sets r and opacity on every circle directly, outside React.
 *
 * - No `progress`: the pattern plays (orbit, radar, tide, fireflies, weave or bloom).
 * - `progress` 0..1: the grid fills in the pattern's own order; a faint trace of the pattern keeps moving underneath so
 *   it never looks stuck. The shown progress follows the prop on a spring, so a jump sweeps through the order.
 * - `state` "success" / "error": the other dots fade from the centre out while the glyph is drawn dot by dot along its
 *   stroke; the cross ends with a short sideways shake. Back to "loading" lets the glyph go into the pattern again.
 *
 * Accessible as a progressbar while loading (indeterminate without progress) and as an image named by the result once
 * resolved; the result is announced once in a polite live region. The loop stops once a result has settled, and holds
 * offscreen and in hidden tabs. Reduced motion: the pattern stands still in one pose and the grid breathes its opacity;
 * fills and glyphs land at once.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SPRING, isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";

export type DotMatrixPattern = "orbit" | "radar" | "tide" | "fireflies" | "weave" | "bloom";
export type DotMatrixState = "loading" | "success" | "error";

export interface DotMatrixLoaderProps {
  /** What the dots play while waiting and, with progress, which dots light up first. Default "orbit". */
  pattern?: DotMatrixPattern;
  /** "success" draws a check, "error" a cross. Default "loading". */
  state?: DotMatrixState;
  /** 0 to 1. Omit it until you know how much work there is. */
  progress?: number;
  /** Width and height in px. Default 56; 32 to 112 reads well. */
  size?: number;
  /** Accessible name while loading. Default "Loading". */
  label?: string;
  /** Accessible name and announcement once the state is "success". Default "Done". */
  doneLabel?: string;
  /** Accessible name and announcement once the state is "error". Default "Failed". */
  failedLabel?: string;
  /** Hide it from assistive technology, when the surrounding control already says what is happening. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Each pattern in words, in the order a picker would list them. */
export const DOT_MATRIX_PATTERNS: { value: DotMatrixPattern; title: string; fills: string }[] = [
  { value: "orbit", title: "Orbit", fills: "square rings from the middle out" },
  { value: "radar", title: "Radar", fills: "clockwise from twelve, like the beam" },
  { value: "tide", title: "Tide", fills: "from the bottom up, under a moving surface" },
  { value: "fireflies", title: "Fireflies", fills: "in a scattered order" },
  { value: "weave", title: "Weave", fills: "back and forth, one row at a time" },
  { value: "bloom", title: "Bloom", fills: "corner to corner along the diagonals" },
];

const N = 7;
const CELLS = N * N;
const C = (N - 1) / 2;
const PITCH = 9;
const VIEW = PITCH * (N + 1);
const R_MIN = 1.05;
const R_MAX = 3.35;
/** How bright a filled dot rests, under the leading one. */
const FILLED = 0.78;
/** How much of the pattern shows through the unfilled part. */
const TRACE = 0.26;
/** Stagger along the glyph stroke, and from the centre out for the fade. */
const DRAW_STEP = 48;
const FADE_STEP = 34;
const POP: SpringConfig = { stiffness: 420, damping: 20, rest: 0.004 };
const SETTLE: SpringConfig = { stiffness: 260, damping: 32.25, rest: 0.002 };

const idx = (x: number, y: number) => y * N + x;
const frac = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A stable 0..1 hash of a cell index. */
function hash(i: number, salt = 0) {
  let h = Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
}

/** Ring (0 at the centre) and position along it, 0..1 clockwise from the ring's top-left corner. */
function ringOf(x: number, y: number) {
  const dx = x - C;
  const dy = y - C;
  const k = Math.max(Math.abs(dx), Math.abs(dy));
  if (k === 0) return { k, pos: 0, len: 1 };
  const side = 2 * k;
  const len = 4 * side;
  let p: number;
  if (dy === -k) p = dx + k;
  else if (dx === k) p = side + dy + k;
  else if (dy === k) p = 2 * side + (k - dx);
  else p = 3 * side + (k - dy);
  return { k, pos: p / len, len };
}

const GEO = Array.from({ length: CELLS }, (_, i) => {
  const x = i % N;
  const y = Math.floor(i / N);
  const ring = ringOf(x, y);
  // Angle clockwise from twelve o'clock, 0..1.
  const ang = frac(Math.atan2(x - C, C - y) / (2 * Math.PI));
  return { x, y, ...ring, ang, dist: Math.hypot(x - C, y - C) };
});

/** Boustrophedon walk: row 0 left to right, row 1 right to left, and so on. */
const WEAVE_PATH = Array.from({ length: CELLS }, (_, i) => {
  const y = Math.floor(i / N);
  const x = y % 2 === 0 ? i % N : N - 1 - (i % N);
  return idx(x, y);
});
const WEAVE_POS = new Array<number>(CELLS);
WEAVE_PATH.forEach((cell, step) => (WEAVE_POS[cell] = step));

/** Position of each cell in the pattern's fill order, 0..CELLS-1. */
function rankBy(key: (i: number) => number): number[] {
  const order = Array.from({ length: CELLS }, (_, i) => i).sort((a, b) => key(a) - key(b) || a - b);
  const rank = new Array<number>(CELLS);
  order.forEach((cell, r) => (rank[cell] = r));
  return rank;
}
const FILL_RANK: Record<DotMatrixPattern, number[]> = {
  orbit: rankBy((i) => GEO[i]!.k * 10 + GEO[i]!.pos),
  radar: rankBy((i) => (GEO[i]!.k === 0 ? -1 : GEO[i]!.ang * 100 + GEO[i]!.dist)),
  tide: rankBy((i) => (N - 1 - GEO[i]!.y) * 10 + GEO[i]!.x),
  fireflies: rankBy((i) => hash(i, 3)),
  weave: rankBy((i) => WEAVE_POS[i]!),
  bloom: rankBy((i) => (GEO[i]!.x + GEO[i]!.y) * 10 + GEO[i]!.x),
};

/** The pattern's brightness for every cell at time t (seconds), 0..1. */
function playPattern(pattern: DotMatrixPattern, t: number, out: Float32Array) {
  for (let i = 0; i < CELLS; i++) {
    const g = GEO[i]!;
    let v = 0;
    switch (pattern) {
      case "orbit": {
        if (g.k === 0) v = 0.3 + 0.2 * Math.sin(t * 3);
        else {
          // Outer and inner rings run one way, the middle ring the other.
          const speed = g.k === 3 ? 0.55 : g.k === 2 ? -0.7 : 0.9;
          const behind = frac((speed > 0 ? 1 : -1) * (frac(t * Math.abs(speed)) - g.pos));
          const tail = g.k === 3 ? 6 : 4;
          v = Math.pow(clamp01(1 - (behind * g.len) / tail), 1.6) * (g.k === 2 ? 0.8 : 1);
        }
        break;
      }
      case "radar": {
        const beam = frac(t * 0.42);
        const behind = frac(beam - g.ang);
        v = g.k === 0 ? 0.55 : Math.pow(clamp01(1 - behind * 3.2), 2) * (0.55 + 0.15 * g.k);
        // A few cells answer the beam with a short blip.
        if (g.k > 1 && hash(i, 11) > 0.82 && behind < 0.25) v = Math.max(v, 1 - behind * 2.4);
        break;
      }
      case "tide": {
        const row = N - 1 - g.y;
        const surface = 2.6 + 1.1 * Math.sin(g.x * 0.85 - t * 2.6) + 0.45 * Math.sin(g.x * 1.9 + t * 1.7);
        const gap = surface - row;
        v = gap >= 0 ? Math.max(0.28, clamp01(1 - gap * 0.55)) : clamp01(1 + gap * 1.6) * 0.9;
        break;
      }
      case "fireflies": {
        const s = frac(t * (0.45 + 0.35 * hash(i, 5)) + hash(i, 9));
        v = s < 0.22 ? Math.sin((Math.PI * s) / 0.22) : 0;
        v = Math.max(v, 0.06);
        break;
      }
      case "weave": {
        const head = frac(t * 0.46) * CELLS;
        const pos = WEAVE_POS[i]!;
        const a = (head - pos + CELLS) % CELLS;
        const b = (head + CELLS / 2 - pos + CELLS) % CELLS;
        v = Math.max(Math.pow(clamp01(1 - a / 9), 1.7), Math.pow(clamp01(1 - b / 9), 1.7) * 0.75);
        break;
      }
      case "bloom": {
        const w = frac(t * 0.62);
        const front = w * 4.6;
        v = clamp01(1 - Math.abs(g.k - front) * 1.15) * (1 - w * 0.45);
        const w2 = frac(t * 0.62 + 0.5);
        v = Math.max(v, clamp01(1 - Math.abs(g.k - w2 * 4.6) * 1.15) * (1 - w2 * 0.45) * 0.55);
        break;
      }
    }
    out[i] = v;
  }
}

/** Glyph cells in stroke order. The check's short arm then its long arm; the cross one bar, then the other. */
const CHECK = [idx(0, 3), idx(1, 4), idx(2, 5), idx(3, 4), idx(4, 3), idx(5, 2), idx(6, 1)];
const CROSS = [idx(1, 1), idx(2, 2), idx(3, 3), idx(4, 4), idx(5, 5), idx(5, 1), idx(4, 2), idx(2, 4), idx(1, 5)];

/** Delay (ms) before each cell turns to the result: glyph cells along the stroke, the rest from the centre out. */
function resultPlan(glyph: number[]) {
  const order = new Map(glyph.map((cell, k) => [cell, k]));
  return Array.from({ length: CELLS }, (_, i) => {
    const k = order.get(i);
    return k === undefined ? { glyph: false, delay: GEO[i]!.dist * FADE_STEP } : { glyph: true, delay: 90 + k * DRAW_STEP };
  });
}
const PLANS = { success: resultPlan(CHECK), error: resultPlan(CROSS) };

const fixed = (v: number) => String(Math.round(v * 100) / 100);

export function DotMatrixLoader({ pattern = "orbit", state = "loading", progress, size = 56, label = "Loading", doneLabel = "Done", failedLabel = "Failed", decorative = false, className, style }: DotMatrixLoaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const group = useRef<SVGGElement>(null);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const inView = useInView(root, "40px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  // The result is announced once, when the state turns to it (not when it mounts resolved).
  const [said, setSaid] = useState("");
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    setSaid(state === "success" ? doneLabel : state === "error" ? failedLabel : "");
  }

  // Everything the loop reads, refreshed after each commit.
  const props = useRef({ pattern, state, progress, reduced });
  useEffect(() => {
    props.current = { pattern, state, progress, reduced };
  });

  // Animation state that outlives renders.
  const sim = useRef({
    clock: 0,
    shown: { x: progress ?? 0, v: 0 } as SpringState,
    /** 0 = pattern, 1 = fill order, on a spring. */
    det: { x: progress === undefined ? 0 : 1, v: 0 } as SpringState,
    /** Per cell: how far it has turned to the result. */
    res: Array.from({ length: CELLS }, () => ({ x: state === "loading" ? 0 : 1, v: 0 }) as SpringState),
    /** Which glyph the cells currently belong to. */
    glyph: state === "loading" ? null : (state as "success" | "error"),
    since: -1e9,
    shakeFrom: -1e9,
    written: new Float32Array(CELLS * 2).fill(-1),
    play: new Float32Array(CELLS),
    breath: -1,
    shakeWritten: -1,
    wake: () => {},
  });

  // A change of state restarts the result clock; a change of progress or pattern just wakes the loop.
  const lastState = useRef(state);
  useEffect(() => {
    const s = sim.current;
    if (lastState.current !== state) {
      lastState.current = state;
      s.since = s.clock;
      if (state !== "loading") s.glyph = state;
      if (state === "error") s.shakeFrom = s.clock + 90 + CROSS.length * DRAW_STEP;
    }
    s.wake();
  }, [state, progress, pattern, reduced]);

  useEffect(() => {
    const s = sim.current;
    const running = inView && visible;
    let raf = 0;
    let last = 0;
    const write = (i: number, intensity: number) => {
      const el = dots.current[i];
      if (!el) return;
      const r = R_MIN + (R_MAX - R_MIN) * Math.min(1.25, Math.max(0, intensity));
      const o = 0.16 + 0.84 * clamp01(intensity);
      if (Math.abs(s.written[i * 2]! - r) > 0.01) {
        s.written[i * 2] = r;
        el.setAttribute("r", fixed(r));
      }
      if (Math.abs(s.written[i * 2 + 1]! - o) > 0.005) {
        s.written[i * 2 + 1] = o;
        el.setAttribute("opacity", fixed(o));
      }
    };
    const frame = (now: number) => {
      raf = 0;
      // Capped step: a tab coming back does not jump the springs.
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const p = props.current;
      s.clock += dt;
      const resolved = p.state !== "loading";

      // Pattern: frozen in one pose under reduced motion.
      playPattern(p.pattern, p.reduced ? 0.9 : s.clock / 1000, s.play);

      // Progress hand-off and the shown progress.
      const wantDet = p.progress === undefined ? 0 : 1;
      const target = clamp01(p.progress ?? s.shown.x);
      if (p.reduced) {
        s.det = { x: wantDet, v: 0 };
        s.shown = { x: target, v: 0 };
      } else {
        s.det = isSettled(s.det, wantDet, SETTLE) ? { x: wantDet, v: 0 } : stepSpring(s.det, wantDet, dt, SETTLE);
        s.shown = isSettled(s.shown, target, SPRING.glide) ? { x: target, v: 0 } : stepSpring(s.shown, target, dt, { ...SPRING.glide, rest: 0.0005 });
      }
      const rank = FILL_RANK[p.pattern];
      const front = s.shown.x * CELLS;
      const plan = s.glyph ? PLANS[s.glyph] : null;
      let moving = !resolved || !isSettled(s.det, wantDet, SETTLE);
      for (let i = 0; i < CELLS; i++) {
        const play = s.play[i]!;
        // Fill: whole dots behind the front, the leading dot brightest.
        const r = rank[i]!;
        const f = clamp01(front - r);
        const lead = front > r && front < r + 1.6 ? 1 - Math.abs(front - r - 0.8) / 0.8 : 0;
        const filled = Math.max(f * FILLED, lead * 1.02, TRACE * play);
        const base = play + (filled - play) * s.det.x;
        // Result.
        const cell = s.res[i]!;
        const want = resolved && plan && s.clock - s.since >= (p.reduced ? 0 : plan[i]!.delay) ? 1 : 0;
        if (p.reduced) s.res[i] = { x: want, v: 0 };
        else if (!isSettled(cell, want, POP)) {
          s.res[i] = stepSpring(cell, want, dt, plan?.[i]!.glyph ? POP : SETTLE);
          moving = true;
        } else s.res[i] = { x: want, v: 0 };
        if (resolved && want === 0) moving = true;
        const k = s.res[i]!.x;
        const end = plan?.[i]!.glyph ? 1 : 0.035;
        write(i, base + (end - base) * k);
      }

      // The cross lands with a short sideways shake.
      const since = s.clock - s.shakeFrom;
      const shake = !p.reduced && since >= 0 && since < 520 ? 2.6 * Math.exp(-since / 140) * Math.sin(since / 26) : 0;
      if (shake !== 0) moving = true;
      if (Math.abs(shake - s.shakeWritten) > 0.01) {
        s.shakeWritten = shake;
        group.current?.setAttribute("transform", `translate(${fixed(shake)} 0)`);
      }
      // Reduced motion: the whole grid breathes while work goes on.
      const breath = p.reduced && !resolved ? 0.7 + 0.3 * Math.cos((s.clock / 2600) * 2 * Math.PI) : 1;
      if (Math.abs(breath - s.breath) > 0.005) {
        s.breath = breath;
        group.current?.setAttribute("opacity", fixed(breath));
      }
      if (moving && running) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    s.wake = () => {
      if (!raf && running) raf = requestAnimationFrame(frame);
    };
    s.wake();
    return () => {
      cancelAnimationFrame(raf);
      s.wake = () => {};
    };
  }, [inView, visible]);

  const pct = progress === undefined ? undefined : Math.round(clamp01(progress) * 100);
  const a11y = decorative
    ? { "aria-hidden": true as const }
    : state === "loading"
      ? { role: "progressbar", "aria-label": label, "aria-valuemin": pct === undefined ? undefined : 0, "aria-valuemax": pct === undefined ? undefined : 100, "aria-valuenow": pct }
      : { role: "img", "aria-label": state === "success" ? doneLabel : failedLabel };

  return (
    <div
      ref={root}
      data-slot="dot-matrix-loader"
      data-state={state}
      className={cn(
        "relative inline-grid shrink-0 place-items-center text-foreground transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)",
        "data-[state=success]:text-emerald-600 dark:data-[state=success]:text-emerald-400 data-[state=error]:text-red-600 dark:data-[state=error]:text-red-400",
        className,
      )}
      style={{ width: size, height: size, ...style }}
    >
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} width={size} height={size} className="overflow-visible" {...a11y}>
        <g ref={group}>
          {GEO.map((g, i) => (
            <circle
              key={i}
              ref={(el) => void (dots.current[i] = el)}
              cx={PITCH * (g.x + 1)}
              cy={PITCH * (g.y + 1)}
              r={R_MIN + (R_MAX - R_MIN) * 0.2}
              opacity={0.3}
              fill="currentColor"
            />
          ))}
        </g>
      </svg>
      {!decorative && (
        <span role="status" className="sr-only">
          {said}
        </span>
      )}
    </div>
  );
}

export default DotMatrixLoader;
