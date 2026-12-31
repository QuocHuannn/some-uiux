/* Ink: a line of points becomes a stroke that is thick going down and thin going up, wet from one place to another. */

import type { Point } from "./hand";

export interface Sample {
  x: number;
  y: number;
  /** Across the line. */
  nx: number;
  ny: number;
  /** Half the width of the ink here. */
  w: number;
  /** When the pen gets here, 0 to 1: slow in the turns, fast on the straights. */
  t: number;
}
export interface Ink {
  samples: Sample[];
  /** Between two samples. */
  step: number;
  length: number;
  dot: boolean;
}

/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/script-footer/{ink,use-pen}.ts at 00caacd: a
   curve through hand-placed points with even samples, ink as an outline that tapers at both ends, and one line that runs
   from where it is to where it should be. Rewritten for some-uiux without a motion library; the outline is written in
   pieces, so a long name costs the same per frame as a short one. */

const gap = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A smooth way through the points (a centripetal spline: it never overshoots in a tight turn), in even steps. */
export function smooth(points: readonly Point[], step: number): Point[] {
  const out: Point[] = [];
  let done = 0;
  let last: Point | null = null;
  const visit = (p: Point) => {
    if (!last) out.push(p);
    else {
      const d = gap(last, p);
      for (let due = out.length * step; due <= done + d && d > 0; due += step) {
        const k = (due - done) / d;
        out.push([last[0] + (p[0] - last[0]) * k, last[1] + (p[1] - last[1]) * k]);
      }
      done += d;
    }
    last = p;
  };
  for (let i = 0; i < points.length - 1; i++) {
    const [p1, p2] = [points[i]!, points[i + 1]!];
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const [a, b, c] = [gap(p0, p1), gap(p1, p2), gap(p2, p3)].map((d) => Math.max(Math.sqrt(d), 1e-3)) as [number, number, number];
    const slope = (k: 0 | 1): [number, number] => {
      const mid = (p2[k] - p1[k]) / b;
      const m1 = p0 === p1 ? mid : ((p1[k] - p0[k]) / a) * (b / (a + b)) + mid * (a / (a + b));
      const m2 = p3 === p2 ? mid : mid * (c / (b + c)) + ((p3[k] - p2[k]) / c) * (b / (b + c));
      return [m1 * b, m2 * b];
    };
    const [sx, ex] = slope(0);
    const [sy, ey] = slope(1);
    const many = Math.max(4, Math.ceil(gap(p1, p2) / 2));
    for (let q = i ? 1 : 0; q <= many; q++) {
      const t = q / many;
      const [t2, t3] = [t * t, t * t * t];
      const [h1, h2, h3, h4] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2];
      visit([h1 * p1[0] + h2 * sx + h3 * p2[0] + h4 * ex, h1 * p1[1] + h2 * sy + h3 * p2[1] + h4 * ey]);
    }
  }
  return out;
}

/** The same way as one SVG path, for a pen of even width. */
export function linePath(points: readonly Point[]): string {
  const r = (n: number) => String(Math.round(n * 10) / 10);
  let d = "";
  smooth(points, 7).forEach((p, i, all) => {
    const next = all[i + 1];
    if (!i) d = `M${r(p[0])} ${r(p[1])}`;
    else if (next) d += `Q${r(p[0])} ${r(p[1])} ${r((p[0] + next[0]) / 2)} ${r((p[1] + next[1]) / 2)}`;
  });
  const end = points[points.length - 1];
  return end ? `${d}L${r(end[0])} ${r(end[1])}` : "";
}

/** `contrast` is how much thinner the pen is going up than going down, 0 to 1. */
export function makeInk(points: readonly Point[], weight: number, contrast = 0.5, step = Math.max(0.9, weight * 0.3)): Ink {
  // A dot is pressed, not drawn: it is round, and as wide as the pen gets.
  const dot = points.reduce((sum, p, i) => (i ? sum + gap(points[i - 1]!, p) : 0), 0) < weight;
  const line = points.length > 1 ? smooth(points, dot ? Math.min(step, weight / 9) : step) : [];
  let clock = 0;
  let width = 0;
  const samples = line.map((p, i): Sample => {
    const a = line[i - 1] ?? p;
    const b = line[i + 1] ?? p;
    const d = gap(a, b) || 1;
    const [ex, ey] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    const want = dot ? weight * 0.56 : (weight / 2) * (1 - contrast * (1 - Math.max(0, ey) ** 0.8));
    // The pen swells and thins over a little way, not at once.
    width = i ? width + (want - width) * 0.22 : want;
    const bent = i && i < line.length - 1 ? 1 - d / (2 * step) : 0;
    clock += 1 + 6 * Math.sqrt(Math.max(0, bent));
    return { x: p[0], y: p[1], nx: -ey, ny: ex, w: width, t: clock };
  });
  for (const s of samples) s.t /= clock || 1;
  return { samples, step, length: Math.max(0, samples.length - 1) * step, dot };
}

/** How far the pen is at a moment from 0 to 1, in samples. */
export function sampleAt({ samples }: Ink, t: number): number {
  if (t >= 1) return samples.length - 1;
  let [lo, hi] = [0, samples.length - 1];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid]!.t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const f = (n: number) => n.toFixed(2);

/** The outline of the ink between two samples, with round ends, thinner towards the ends that taper. `scale` makes all of it wider. */
export function inkPath({ samples, dot }: Ink, from: number, to: number, taper: { start?: boolean; end?: boolean } = { start: true, end: true }, scale = 1): string {
  const a = Math.max(0, Math.ceil(from));
  const b = Math.min(samples.length - 1, Math.floor(to));
  if (b - a < 1) return "";
  const near: string[] = [];
  const far: string[] = [];
  const width = (i: number) => {
    const end = Math.min(taper.start ? i - a : Infinity, taper.end ? b - i : Infinity);
    return samples[i]!.w * scale * (end < 7 && !dot ? 0.45 + 0.55 * Math.sqrt(end / 7) : 1);
  };
  let cusps = "";
  for (let i = a; i <= b; i++) {
    const s = samples[i]!;
    const w = width(i);
    near.push(`${f(s.x + s.nx * w)} ${f(s.y + s.ny * w)}`);
    far.push(`${f(s.x - s.nx * w)} ${f(s.y - s.ny * w)}`);
    // Where the pen turns back the outline folds over itself: a dot of ink fills the point.
    const p = samples[i - 1];
    if (p && s.nx * p.nx + s.ny * p.ny < 0.55) cusps += `M${f(s.x - w)} ${f(s.y)}a${f(w)} ${f(w)} 0 1 0 ${f(2 * w)} 0a${f(w)} ${f(w)} 0 1 0 ${f(-2 * w)} 0Z`;
  }
  const [r1, r2] = [f(width(b)), f(width(a))];
  return `M${near.join("L")}A${r1} ${r1} 0 0 0 ${far.reverse().join("L")}A${r2} ${r2} 0 0 0 ${near[0]}Z${cusps}`;
}

/* ── The line that runs ── */

const direction = (a: Point | undefined, b: Point | undefined): Point => {
  if (!a || !b) return [1, 0];
  const d = gap(a, b) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
/** From the end of one line into the start of the next, in one swing that leaves and arrives in the direction they have. */
function bridge(wet: readonly Point[], goal: readonly Point[], room: number): Point[] {
  const a = wet[wet.length - 1];
  const b = goal[0];
  if (!a || !b) return [];
  const d = gap(a, b);
  if (d < 6) return [];
  const swing = Math.min(240, d * 0.5);
  const out = direction(wet[wet.length - 2], a);
  const into = direction(b, goal[1]);
  // The swing stays on the paper.
  const inside = (x: number) => Math.min(Math.max(x, Math.min(4, a[0], b[0])), Math.max(room - 4, a[0], b[0]));
  const [x1, y1] = [inside(a[0] + out[0] * swing), a[1] + out[1] * swing];
  const [x2, y2] = [inside(b[0] - into[0] * swing), b[1] - into[1] * swing];
  const many = Math.max(3, Math.min(12, Math.round(d / 24)));
  return Array.from({ length: many - 1 }, (_, i): Point => {
    const t = (i + 1) / many;
    const [k0, k1, k2, k3] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return [k0 * a[0] + k1 * x1 + k2 * x2 + k3 * b[0], k0 * a[1] + k1 * y1 + k2 * y2 + k3 * b[1]];
  });
}

const RUN_STEP = 2;
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** One line of ink that is somewhere, and runs to somewhere else when it is told to, also in the middle of running. */
export function createRunner(draw: (d: string) => void) {
  let ink: Ink | null = null;
  let [from, to, scale, weight] = [0, 0, 1, 1];
  let resting = true;
  let frame = 0;
  const paint = () => draw(ink ? inkPath(ink, from, to, undefined, scale) : "");
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const rest = (line: readonly Point[], w: number) => {
    stop();
    weight = w;
    scale = 1;
    ink = line.length > 1 ? makeInk(line, w, 0.3, RUN_STEP) : null;
    [from, to] = [0, ink ? ink.samples.length - 1 : 0];
    resting = true;
    paint();
  };
  return {
    rest,
    stop,
    clear: () => rest([], 1),
    /** `either` says the line can be drawn from both ends, `room` is the width of the paper. */
    run(line: readonly Point[], w: number, either: boolean, room: number) {
      stop();
      const seen = ink ? ink.samples.slice(Math.max(0, Math.ceil(from)), Math.floor(to) + 1) : [];
      let wet = seen.filter((_, i) => i % 7 === 0 || i === seen.length - 1).map((s): Point => [s.x, s.y]);
      let goal = [...line];
      const middle = goal[goal.length >> 1]!;
      // Ink at rest can leave from either end, and arrives at the end that is nearer.
      if (resting && wet.length > 1 && gap(wet[0]!, middle) < gap(wet[wet.length - 1]!, middle)) wet = wet.reverse();
      const end = wet[wet.length - 1];
      if (either && end && gap(end, goal[goal.length - 1]!) < gap(end, goal[0]!)) goal = goal.reverse();
      const was = weight * scale;
      weight = w;
      const wetEnd = Math.max(0, smooth(wet, RUN_STEP).length - 1);
      const goalLength = smooth(goal, RUN_STEP).length - 1;
      ink = makeInk([...wet, ...bridge(wet, goal, room), ...goal], w, 0.3, RUN_STEP);
      const all = ink.samples.length - 1;
      const tailEnd = Math.max(0, all - goalLength);
      const firstScale = wet.length ? was / w : 1;
      const ms = Math.min(950, Math.max(300, 260 + (all - wetEnd) * RUN_STEP * 0.62));
      // Ink on its way is already pulling its end along: sent on again and again it stays one line and never becomes a knot.
      const pull = resting ? (t: number) => inOut(Math.max(0, (t - 0.12) / 0.88)) : outCubic;
      resting = false;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / ms);
        to = wetEnd + (all - wetEnd) * outCubic(Math.min(1, t * 1.18));
        from = Math.min(to - 2, tailEnd * pull(t));
        from = Math.max(0, from);
        scale = firstScale + (1 - firstScale) * t;
        if (t < 1) {
          paint();
          frame = requestAnimationFrame(step);
          return;
        }
        rest(goal, w);
      };
      frame = requestAnimationFrame(step);
    },
  };
}
