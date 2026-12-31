/** @registry part-of="ribbon-button" */
/** The bow: its shape while tied, how it gives as an end is pulled, and the loose ribbon afterwards. No React, no DOM. */

export type Pt = readonly [number, number];
type Curve = readonly [Pt, Pt, Pt, Pt];

/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/ribbon-finish.tsx and components/ribbon-finish/chain.ts at 6b1967e.
   Rewritten for some-uiux: a flat ribbon with a front, a back and cut ends instead of a line, either end can be pulled, the
   untied ribbon is simulated and stays in the hand until it is let go, and the bow can tie itself again. */

/** Where the knot is in the drawing, and the drawing's size. */
export const VIEW = { left: 90, top: 50, width: 160, height: 116 } as const;

/** Every path of the bow, by name. */
export const PARTS = ["backL", "backR", "frontL", "frontR", "sheenL", "sheenR", "foldL", "foldR", "tailL", "tailR", "tailSheenL", "tailSheenR", "looseBack", "looseFront"] as const;
export type BowPaths = Record<(typeof PARTS)[number], string>;

/** Half the height of the button, px: the knot sits in its middle. */
export const HALF = 32;
/** So much ribbon has to be drawn through the knot before it opens, px. */
export const OPEN_AT = 88;
export const WIDTH = 14;

const ROOTS: readonly [Pt, Pt] = [[-2, 4], [2, 4]];
const ENDS: readonly [Pt, Pt] = [[-22, 63], [27, 58]];
const BENDS: readonly [Pt, Pt] = [[-3, 36], [6, 30]];
const LENGTHS = ENDS.map((e, i) => Math.hypot(e[0] - ROOTS[i]![0], e[1] - ROOTS[i]![1]));

/** The left loop: over the top and round, then back under to the knot. The right one is its mirror. */
const OVER: readonly Curve[] = [
  [[-1, -3], [-13, -29], [-40, -38], [-53, -22]],
  [[-53, -22], [-58, -15], [-58, -7], [-54, -1]],
];
const UNDER: readonly Curve[] = [
  [[-54, -1], [-49, 9], [-38, 12], [-28, 10]],
  [[-28, 10], [-18, 8], [-8, 5], [-1, 2]],
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => v.toFixed(1);

function sample(curves: readonly Curve[], steps: number): Pt[] {
  const out: Pt[] = [];
  curves.forEach(([a, b, c, d], k) => {
    for (let i = k ? 1 : 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
      out.push([w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0], w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1]]);
    }
  });
  return out;
}

const normal = (p: readonly Pt[], i: number): Pt => {
  const a = p[Math.max(0, i - 1)]!;
  const b = p[Math.min(p.length - 1, i + 1)]!;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};

/** A strip of ribbon along `p`, `width(t)` wide, moved sideways by `shift(t)`; `cut` gives its end a swallow tail. */
function strip(p: readonly Pt[], width: (t: number) => number, shift: (t: number) => number = () => 0, cut = false): string {
  if (p.length < 2) return "";
  const one: string[] = [];
  const two: string[] = [];
  const last = p.length - 1;
  p.forEach((q, i) => {
    const t = i / last;
    const [nx, ny] = normal(p, i);
    const w = width(t) / 2;
    const s = shift(t);
    one.push(`${n(q[0] + nx * (s + w))} ${n(q[1] + ny * (s + w))}`);
    two.push(`${n(q[0] + nx * (s - w))} ${n(q[1] + ny * (s - w))}`);
  });
  let end = "";
  if (cut) {
    const [nx, ny] = normal(p, last);
    const e = p[last]!;
    const deep = width(1) * 0.5;
    end = `L${n(e[0] - ny * deep)} ${n(e[1] + nx * deep)}`;
  }
  return `M${one.join("L")}${end}L${two.reverse().join("L")}Z`;
}

const wide = (t: number) => 5 + (WIDTH - 3) * Math.sin(Math.PI * clamp(t * 0.86 + 0.02, 0, 1)) ** 0.8;
const wideUnder = (t: number) => 5 + (WIDTH - 5) * Math.sin(Math.PI * clamp(t * 0.9 + 0.08, 0, 1)) ** 0.8;
const wideTail = (t: number) => mix(6, WIDTH, Math.min(1, t * 2.2));

const crease = (p: readonly Pt[], k: number) => [-1.7, 1.5].map((at, i) => strip(p.slice(1, 6 - i), (t) => 1.1 * (1 - t) * k, (t) => at * (1 + t * 0.7) * k)).join("");

export interface BowPose {
  /** Where both ends are, from the knot. */
  ends: readonly [Pt, Pt];
  /** The bend of a tail trails behind its end by this much. */
  lag: readonly [Pt, Pt];
  /** Size of the left and the right loop, 0 to 1. */
  loops: readonly [number, number];
  /** Loops nodding, radians. */
  nod: number;
}

export const RESTING: BowPose = { ends: ENDS, lag: [[0, 0], [0, 0]], loops: [1, 1], nod: 0 };

export function tailLine(pose: BowPose, side: 0 | 1): Pt[] {
  const root = ROOTS[side]!;
  const end = pose.ends[side]!;
  const rest = ENDS[side]!;
  const length = Math.hypot(end[0] - root[0], end[1] - root[1]);
  const taut = clamp((length - LENGTHS[side]!) / 36, 0, 1);
  const mid: Pt = [(root[0] + end[0]) / 2, (root[1] + end[1]) / 2];
  const slack: Pt = [BENDS[side]![0] + (end[0] - rest[0]) * 0.45 - pose.lag[side]![0], BENDS[side]![1] + (end[1] - rest[1]) * 0.45 - pose.lag[side]![1]];
  const c: Pt = [mix(slack[0], mid[0], taut), mix(slack[1], mid[1], taut)];
  return sample([[root, [mix(root[0], c[0], 0.66), mix(root[1], c[1], 0.66)], [mix(end[0], c[0], 0.66), mix(end[1], c[1], 0.66)], end]], 12);
}

export function tiedPaths(pose: BowPose): BowPaths {
  const loop = (side: 0 | 1, curves: readonly Curve[]) => {
    const flip = side ? -1 : 1;
    const k = Math.max(0.001, pose.loops[side]);
    const turn = pose.nod * flip;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return sample(curves, 10).map(([x, y]): Pt => {
      const [px, py] = [x * k, y * k];
      return [(px * c + py * s) * flip, -px * s + py * c];
    });
  };
  const grow = (side: 0 | 1) => mix(0.3, 1, clamp(pose.loops[side] * 1.4, 0, 1));
  const over = [loop(0, OVER), loop(1, OVER)] as const;
  const under = [loop(0, UNDER), loop(1, UNDER)] as const;
  const tails = [tailLine(pose, 0), tailLine(pose, 1)] as const;
  const seen = (side: 0 | 1, d: string) => (pose.loops[side] < 0.05 ? "" : d);
  return {
    backL: seen(0, strip(under[0], (t) => wideUnder(t) * grow(0))),
    backR: seen(1, strip(under[1], (t) => wideUnder(t) * grow(1))),
    frontL: seen(0, strip(over[0], (t) => wide(t) * grow(0))),
    frontR: seen(1, strip(over[1], (t) => wide(t) * grow(1))),
    sheenL: seen(0, strip(over[0].slice(2, 13), (t) => 4.4 * Math.sin(Math.PI * t) * grow(0), () => -2.2)),
    sheenR: seen(1, strip(over[1].slice(2, 13), (t) => 4.4 * Math.sin(Math.PI * t) * grow(1), () => 2.2)),
    // Two creases on each loop, where it is gathered into the knot.
    foldL: seen(0, crease(over[0], grow(0))),
    foldR: seen(1, crease(over[1], grow(1))),
    tailL: strip(tails[0], wideTail, undefined, true),
    tailR: strip(tails[1], wideTail, undefined, true),
    tailSheenL: strip(tails[0], (t) => 3 * Math.sin(Math.PI * t), () => 2),
    tailSheenR: strip(tails[1], (t) => 3 * Math.sin(Math.PI * t), () => 2),
    looseBack: "",
    looseFront: "",
  };
}

const EMPTY = Object.fromEntries(PARTS.map((p) => [p, ""])) as BowPaths;

/** Even steps along a line. */
function resample(p: readonly Pt[], count: number): Pt[] {
  const at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const total = at.at(-1)!;
  let k = 1;
  return Array.from({ length: count }, (_, i) => {
    const want = (total * i) / (count - 1);
    while (k < p.length - 1 && at[k]! < want) k++;
    const t = clamp((want - at[k - 1]!) / (at[k]! - at[k - 1]! || 1), 0, 1);
    return [mix(p[k - 1]![0], p[k]![0], t), mix(p[k - 1]![1], p[k]![1], t)];
  });
}

const LINKS = 26;
const AUTO = 0.44;

export type BowMode = "tied" | "held" | "auto" | "loose" | "gone";

export class Bow {
  mode: BowMode = "tied";
  /** Offset of each end from where it hangs, and its speed. */
  private off = [
    { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 },
    { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 },
  ];
  private nod = 0;
  private vnod = 0;
  private size = 1;
  private vsize = 0;
  private side: 0 | 1 = 1;
  private hold: { x: number; y: number } | null = null;
  private t = 0;
  private from: Pt = [0, 0];
  private x = new Float64Array(LINKS);
  private y = new Float64Array(LINKS);
  private px = new Float64Array(LINKS);
  private py = new Float64Array(LINKS);
  private link = 1;
  private turn = 0;
  /** Seconds since the loose ribbon was let go. */
  private free = 0;

  /** Where an end hangs right now. */
  end(side: 0 | 1): Pt {
    return [ENDS[side]![0] + this.off[side]!.x, ENDS[side]![1] + this.off[side]!.y];
  }

  /** How much of the way to open, 0 to 1. */
  get drawn() {
    const e = this.end(this.side);
    const r = ROOTS[this.side]!;
    return clamp((Math.hypot(e[0] - r[0], e[1] - r[1]) - LENGTHS[this.side]!) / OPEN_AT, 0, 1);
  }

  get opacity() {
    return this.mode === "loose" ? 1 - clamp((this.free - 0.3) / 0.4, 0, 1) : 1;
  }

  private pose(): BowPose {
    const d = this.drawn;
    const near = 1 - 0.96 * Math.min(1, d * 1.3) ** 0.9;
    const far = 1 - 0.9 * d ** 1.15;
    const k = this.size;
    return {
      ends: [this.end(0), this.end(1)],
      lag: [
        [this.off[0]!.x - this.off[0]!.lx, this.off[0]!.y - this.off[0]!.ly],
        [this.off[1]!.x - this.off[1]!.lx, this.off[1]!.y - this.off[1]!.ly],
      ],
      loops: this.side ? [far * k, near * k] : [near * k, far * k],
      nod: this.nod,
    };
  }

  nudge() {
    if (this.mode !== "tied") return;
    this.vnod += 1.9;
    this.off[0]!.vx -= 70;
    this.off[1]!.vx += 85;
    this.off[1]!.vy -= 40;
  }

  grab(side: 0 | 1, x: number, y: number) {
    this.side = side;
    this.mode = "held";
    this.hold = { x, y };
  }

  drag(x: number, y: number) {
    this.hold = { x, y };
  }

  /** Let go: a tied ribbon springs back, a loose one falls. */
  drop() {
    this.hold = null;
    if (this.mode === "held") this.mode = "tied";
  }

  play(side: 0 | 1 = 1) {
    if (this.drawn < 0.02) this.side = side;
    this.hold = null;
    this.mode = "auto";
    this.t = 0;
    this.from = this.end(this.side);
  }

  /** The knot is open: from here on it is one ribbon. */
  open() {
    const pose = this.pose();
    const line = [...tailLine(pose, 0).reverse(), ...tailLine(pose, 1)];
    const p = resample(line, LINKS);
    this.link = p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1]), 0) / (LINKS - 1);
    const o = this.off[this.side]!;
    p.forEach(([x, y], i) => {
      const along = this.side ? i / (LINKS - 1) : 1 - i / (LINKS - 1);
      this.x[i] = x;
      this.y[i] = y;
      // px per 1/120 s: the pulled end already moves, the rest is dragged along.
      this.px[i] = x - clamp(o.vx, -900, 900) * along * 0.004;
      this.py[i] = y - clamp(o.vy, -900, 900) * along * 0.004 + Math.sin(i * 0.9) * 0.5;
    });
    this.turn = 0;
    this.free = 0;
    this.mode = "loose";
  }

  /** Ties it again: the loops fill from the knot. */
  tie(still: boolean) {
    this.off.forEach((o) => Object.assign(o, { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 }));
    if (!still) {
      this.off[0]!.y = this.off[1]!.y = -34;
      this.off[0]!.x = 12;
      this.off[1]!.x = -14;
    }
    this.hold = null;
    this.nod = this.vnod = 0;
    this.size = still ? 1 : 0.1;
    this.vsize = 0;
    this.mode = "tied";
  }

  gone() {
    this.hold = null;
    this.mode = "gone";
  }

  /** Moves on by `dt` seconds. "open" the moment the knot gives, "still" when there is nothing left to move. */
  step(dt: number): "busy" | "still" | "open" {
    if (this.mode === "gone") return "still";
    if (this.mode === "loose") return this.fall(dt);
    const pulled = this.off[this.side]!;
    if (this.mode === "held" && this.hold) {
      const [x, y] = [this.hold.x - ENDS[this.side]![0], this.hold.y - ENDS[this.side]![1]];
      pulled.vx = mix(pulled.vx, (x - pulled.x) / Math.max(dt, 1 / 240), 0.4);
      pulled.vy = mix(pulled.vy, (y - pulled.y) / Math.max(dt, 1 / 240), 0.4);
      this.vnod += clamp((y - pulled.y) * 0.05, -0.6, 0.6);
      pulled.x = x;
      pulled.y = y;
    } else if (this.mode === "auto") {
      this.t = Math.min(1, this.t + dt / AUTO);
      const e = this.t * this.t * (1.7 - 0.7 * this.t);
      const far = LENGTHS[this.side]! + OPEN_AT + 1;
      const [dx, dy] = this.side ? [0.42, 0.907] : [-0.36, 0.933];
      const bow = Math.sin(Math.PI * this.t) * 9;
      const x = mix(this.from[0], ROOTS[this.side]![0] + dx * far, e) + dy * bow - ENDS[this.side]![0];
      const y = mix(this.from[1], ROOTS[this.side]![1] + dy * far, e) - dx * bow - ENDS[this.side]![1];
      pulled.vx = (x - pulled.x) / Math.max(dt, 1 / 240);
      pulled.vy = (y - pulled.y) / Math.max(dt, 1 / 240);
      pulled.x = x;
      pulled.y = y;
    }
    // Short steps, so the springs are the same at any frame rate.
    let move = 0;
    for (let left = dt; left > 1e-6; left -= 1 / 240) {
      const h = Math.min(1 / 240, left);
      this.off.forEach((o, i) => {
        if (i !== this.side || this.mode === "tied") {
          o.vx += (-260 * o.x - 15 * o.vx) * h;
          o.vy += (-260 * o.y - 15 * o.vy) * h;
          o.x += o.vx * h;
          o.y += o.vy * h;
        }
        o.lx += (o.x - o.lx) * Math.min(1, 13 * h);
        o.ly += (o.y - o.ly) * Math.min(1, 13 * h);
        move = Math.max(move, Math.hypot(o.vx, o.vy) / 60, Math.hypot(o.x - o.lx, o.y - o.ly));
      });
      this.vnod += (-210 * this.nod - 11 * this.vnod) * h;
      this.nod = clamp(this.nod + this.vnod * h, -0.4, 0.4);
      this.vsize += (420 * (1 - this.size) - 22 * this.vsize) * h;
      this.size += this.vsize * h;
    }
    if (this.mode !== "tied" && this.drawn >= 1) return "open";
    const rest = this.mode === "tied" && move < 0.12 && Math.hypot(this.off[this.side]!.x, this.off[this.side]!.y) < 0.2 && Math.abs(this.nod) < 0.003 && Math.abs(this.vnod) < 0.05 && Math.abs(1 - this.size) < 0.004;
    if (!rest) return this.mode === "held" && move < 0.05 && Math.abs(this.vnod) < 0.02 ? "still" : "busy";
    this.off.forEach((o) => Object.assign(o, { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 }));
    this.nod = this.vnod = 0;
    this.size = 1;
    return "still";
  }

  private fall(dt: number): "busy" | "still" {
    const { x, y, px, py } = this;
    const pin = this.hold ? (this.side ? LINKS - 1 : 0) : -1;
    if (!this.hold) this.free += dt;
    this.turn += dt * (this.hold ? 1.2 : 4.5);
    if (this.free > 0.72) {
      this.mode = "gone";
      return "still";
    }
    const h = 1 / 120;
    for (let left = dt; left > 1e-6; left -= h) {
      for (let i = 0; i < LINKS; i++) {
        const [vx, vy] = [(x[i]! - px[i]!) * 0.985, (y[i]! - py[i]!) * 0.985];
        px[i] = x[i]!;
        py[i] = y[i]!;
        x[i]! += vx + Math.sin(this.turn * 2 + i * 0.5) * 0.03;
        y[i]! += vy + 1250 * h * h;
      }
      for (let k = 0; k < 9; k++) {
        if (pin >= 0) {
          x[pin] = this.hold!.x;
          y[pin] = this.hold!.y;
        }
        for (let i = 1; i < LINKS; i++) {
          const dx = x[i]! - x[i - 1]!;
          const dy = y[i]! - y[i - 1]!;
          const d = Math.hypot(dx, dy) || 1;
          const c = ((d - this.link) / d) * 0.5;
          x[i - 1]! += dx * c;
          y[i - 1]! += dy * c;
          x[i]! -= dx * c;
          y[i]! -= dy * c;
        }
      }
    }
    return "busy";
  }

  paths(): BowPaths {
    if (this.mode === "gone") return EMPTY;
    if (this.mode !== "loose") return tiedPaths(this.pose());
    // It turns over as it falls: narrow where it is seen from the side, darker where it shows its back.
    const p = Array.from(this.x, (v, i): Pt => [v, this.y[i]!]);
    const face = (i: number) => Math.cos(this.turn * 0.8 + i * 0.42 + 0.4);
    const runs: Record<"looseBack" | "looseFront", string> = { looseBack: "", looseFront: "" };
    for (let a = 0; a < LINKS - 1; ) {
      const front = face(a + 0.5) >= 0;
      let b = a + 1;
      while (b < LINKS - 1 && face(b + 0.5) >= 0 === front) b++;
      const part = p.slice(a, b + 1);
      const from = a;
      const len = b - a;
      runs[front ? "looseFront" : "looseBack"] += strip(part, (t) => Math.max(2.4, WIDTH * Math.abs(face(from + t * len)) ** 0.7));
      a = b;
    }
    return { ...EMPTY, ...runs };
  }
}
