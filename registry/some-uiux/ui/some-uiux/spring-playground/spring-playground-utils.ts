/** @registry part-of="spring-playground" */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#spring.html @3fe7293.

/**
 * Pure spring maths for SpringPlayground, no React: a damped spring integrated in fixed 1 ms steps (semi-implicit Euler,
 * the same steps the live preview takes, so the graph and the moving dot agree), the numbers that describe it, and a CSS
 * `linear()` easing sampled from it that plays the same motion with a plain transition.
 */

export interface SpringConfig {
  /** Pull towards the target. Higher is faster. */
  stiffness: number;
  /** Friction. Higher settles with less bounce. */
  damping: number;
  /** Weight of the moving thing. Higher is slower and swings further. */
  mass: number;
}

export interface SpringPreset {
  id: string;
  label: string;
  config: SpringConfig;
}

export const DEFAULT_SPRING: SpringConfig = { stiffness: 170, damping: 14, mass: 1 };

/** Slider ranges. Outside them a spring either never settles in time or moves faster than a frame. */
export const SPRING_LIMITS = {
  stiffness: { min: 20, max: 1000, step: 10 },
  damping: { min: 1, max: 80, step: 0.5 },
  mass: { min: 0.1, max: 5, step: 0.1 },
} as const;

export const SPRING_PRESETS: SpringPreset[] = [
  { id: "balanced", label: "Balanced", config: DEFAULT_SPRING },
  { id: "gentle", label: "Gentle", config: { stiffness: 120, damping: 14, mass: 1 } },
  { id: "snappy", label: "Snappy", config: { stiffness: 400, damping: 30, mass: 1 } },
  { id: "bouncy", label: "Bouncy", config: { stiffness: 260, damping: 9, mass: 1 } },
  { id: "no-bounce", label: "No bounce", config: { stiffness: 210, damping: 29, mass: 1 } },
];

/** Integration step, seconds. */
const STEP = 1 / 1000;
/** At rest: within 0.1% of the travel and slower than 2% of the travel per second. */
const REST_X = 0.001;
const REST_V = 0.02;
/** A spring that has not settled by then is reported as "over 10 s". */
export const MAX_MS = 10_000;

const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The config held inside SPRING_LIMITS. */
export function clampSpring(c: SpringConfig): SpringConfig {
  const L = SPRING_LIMITS;
  return {
    stiffness: clampTo(c.stiffness, L.stiffness.min, L.stiffness.max),
    damping: clampTo(c.damping, L.damping.min, L.damping.max),
    mass: clampTo(c.mass, L.mass.min, L.mass.max),
  };
}

export const sameSpring = (a: SpringConfig, b: SpringConfig) => a.stiffness === b.stiffness && a.damping === b.damping && a.mass === b.mass;

/** Position and velocity (travel per second) of a running spring. */
export interface SpringState {
  x: number;
  v: number;
}

/** Advances `s` towards `target` by `seconds`, in 1 ms steps. Mutates and returns `s`. */
export function stepSpring(s: SpringState, target: number, c: SpringConfig, seconds: number): SpringState {
  const n = Math.max(1, Math.round(seconds / STEP));
  for (let i = 0; i < n; i++) {
    s.v += ((-c.stiffness * (s.x - target) - c.damping * s.v) / c.mass) * STEP;
    s.x += s.v * STEP;
  }
  return s;
}

/** True once the spring is close enough to `target`, and slow enough, to snap there. `span` is the travel. */
export const atRest = (s: SpringState, target: number, span = 1) => Math.abs(s.x - target) < REST_X * span && Math.abs(s.v) < REST_V * span;

/** Damping ratio: below 1 the spring overshoots, 1 is the fastest settle without overshoot, above 1 it creeps in. */
export const dampingRatio = (c: SpringConfig) => c.damping / (2 * Math.sqrt(c.stiffness * c.mass));

export interface SpringResponse {
  /** Position from 0 to 1, every 4 ms. `t` in ms. */
  samples: { t: number; x: number }[];
  /** When it came to rest, ms; null when it had not by MAX_MS. */
  settleMs: number | null;
  /** Highest point reached, as a share of the travel past the target (0.15 is 15%). */
  overshoot: number;
  /** Lowest and highest position, for the graph's scale. */
  min: number;
  max: number;
  ratio: number;
}

/** How the spring moves from 0 to 1 from rest. */
export function springResponse(c: SpringConfig): SpringResponse {
  const s: SpringState = { x: 0, v: 0 };
  const samples = [{ t: 0, x: 0 }];
  let min = 0;
  let max = 0;
  let settleMs: number | null = null;
  for (let ms = 1; ms <= MAX_MS; ms++) {
    stepSpring(s, 1, c, STEP);
    if (s.x < min) min = s.x;
    if (s.x > max) max = s.x;
    if (atRest(s, 1)) {
      settleMs = ms;
      samples.push({ t: ms, x: 1 });
      break;
    }
    if (ms % 4 === 0) samples.push({ t: ms, x: s.x });
  }
  if (settleMs === null) samples.push({ t: MAX_MS, x: 1 });
  return { samples, settleMs, overshoot: Math.max(0, max - 1), min, max: Math.max(1, max), ratio: dampingRatio(c) };
}

/** Plain words for the damping ratio, so the feel never rests on colour. */
export function springFeel(ratio: number): string {
  if (ratio < 0.98) return "Underdamped";
  if (ratio <= 1.02) return "Critically damped";
  return "Overdamped";
}

/**
 * Drops the points a straight line between their neighbours already draws, to within `epsilon` (Ramer-Douglas-Peucker
 * on the vertical distance, which is the error `linear()` makes between two stops).
 */
function simplify(points: { p: number; x: number }[], epsilon: number) {
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const A = points[a]!;
    const B = points[b]!;
    let far = -1;
    let dist = epsilon;
    for (let i = a + 1; i < b; i++) {
      const P = points[i]!;
      const onLine = A.x + ((B.x - A.x) * (P.p - A.p)) / (B.p - A.p || 1);
      const d = Math.abs(P.x - onLine);
      if (d > dist) {
        dist = d;
        far = i;
      }
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const fixed = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export interface SpringEasing {
  /** Run time to use with the easing, ms, rounded to 10. */
  duration: number;
  /** A CSS `linear()` easing that plays the spring from 0 to 1. */
  easing: string;
}

/**
 * The spring as a CSS easing and duration, for a transition or an animation that cannot run JavaScript. It replays the
 * motion from rest; a spring interrupted halfway keeps its speed, a CSS transition does not.
 */
export function springEasing(c: SpringConfig, response: SpringResponse = springResponse(c)): SpringEasing {
  const total = response.settleMs ?? MAX_MS;
  const points = response.samples.map((s) => ({ p: s.t / total, x: s.x }));
  const kept = simplify(points, 0.004);
  const stops = kept.map((pt, i) => {
    if (i === 0) return "0";
    if (i === kept.length - 1) return "1";
    return `${fixed(pt.x, 3)} ${fixed(pt.p * 100, 1)}%`;
  });
  return { duration: Math.max(10, Math.round(total / 10) * 10), easing: `linear(${stops.join(", ")})` };
}

/** cubic-bezier(x1, y1, x2, y2) as a function of progress 0..1, for the ease row the spring is compared with. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (u: number) => ((ax * u + bx) * u + cx) * u;
  const Y = (u: number) => ((ay * u + by) * u + cy) * u;
  const dX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const err = X(u) - t;
      if (Math.abs(err) < 1e-6) return Y(u);
      const d = dX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0;
    let hi = 1;
    u = t;
    while (hi - lo > 1e-6) {
      if (X(u) < t) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return Y(u);
  };
}
