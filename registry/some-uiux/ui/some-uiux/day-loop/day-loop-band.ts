/* The rubber band: where it lies around its pins, how it moves, and how it snaps. It draws into SVG paths it is given. */

import { stepSpring, type SpringConfig } from "@/lib/some-uiux/motion";

export type Dot = [number, number];

export interface Peg {
  id: string;
  x: number;
  y: number;
  r: number;
}

interface Pin {
  /** "" is home, null is a place on the band that holds no peg. */
  id: string | null;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  /** Which side of the pin the band runs on: -1 outside, 1 inside, and on its way between them. */
  side: number;
  /** How far the stretch after this pin swings out, and how fast. */
  sway: number;
  speed: number;
  /** On its peg, in the hand, or on its way back into the line. */
  mode: "on" | "hand" | "free";
  /** Where between its neighbours a free pin goes. */
  f: number;
  tx: number;
  ty: number;
  tr: number;
}

/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/tight-schedule.tsx at
   f353814: the way a band runs around pins of any size on either side, and a torn band as a chain of beads. Rewritten for
   some-uiux: SVG in theme colours, every change of the plan moves the band by the same springs, a loose band is one
   parabola per stretch, so taking it anywhere never makes it jump. */

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const ease = (t: number) => t * t * (3 - 2 * t);

const ON: SpringConfig = { stiffness: 250, damping: 21 };
const HAND: SpringConfig = { stiffness: 1500, damping: 70 };
const FREE: SpringConfig = { stiffness: 320, damping: 25 };

/** Thick with the whole day free, thin when it is full. */
export const bandWidth = (load: number) => mix(15, 5, clamp(load) ** 1.15);
/** How much the band bends: its longest stretch, `d` long, bulges out by at most 26 units. */
const bendFor = (load: number, d: number) => (Math.min(26, d * 0.13) * (1 - clamp(load)) ** 1.2) / (d * d);

const turnOf = (a: Pin, p: Pin, b: Pin) => (p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x);

/**
 * The middle line of the band around `pins`, closed. Between two pins it is a parabola whose bulge grows with the square
 * of its length: cut anywhere, both halves are the same curve, so a pin can be put into it without a jump.
 */
function bandLine(all: readonly Pin[], width: number, bend: number, tremble = 0): Dot[] {
  const reach = (p: Pin) => p.r + (width / 2) * clamp(p.r / 8);
  // A small pin that lies within the one beside it does not touch the band.
  const pins = all.filter((p, i) => {
    if (p.mode === "on" && p.r > 8) return true;
    return ![all[(i + all.length - 1) % all.length]!, all[(i + 1) % all.length]!].some((q) => q !== p && q.r > p.r && Math.hypot(q.x - p.x, q.y - p.y) + reach(p) <= reach(q));
  });
  const n = pins.length;
  if (n < 2) {
    const p = pins[0]!;
    const r = reach(p) + 3;
    return Array.from({ length: 41 }, (_, i) => [p.x + Math.cos((i / 40) * TAU) * r, p.y + Math.sin((i / 40) * TAU) * r]);
  }
  const legs = pins.map((a, i) => {
    const b = pins[(i + 1) % n]!;
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-3;
    const ex = (b.x - a.x) / d;
    const ey = (b.y - a.y) / d;
    const ra = reach(a) * a.side;
    const rb = reach(b) * b.side;
    const k = clamp((ra - rb) / d, -0.98, 0.98);
    const q = Math.sqrt(1 - k * k);
    const out = bend * d * d;
    // The bulge lifts the band off a pin a little before the straight line would.
    return { a, b, d, ra, rb, at: Math.atan2(k * ey + q * ex, k * ex - q * ey), out, lift: Math.atan((4 * out) / d) };
  });
  /** How far the band goes round the pin between stretch i and the next, and how much of that the bulge takes. */
  const wraps = legs.map((leg, i) => {
    const next = legs[(i + 1) % n]!;
    const g = Math.sign(leg.rb) || 1;
    let by = (next.at - leg.at) * -g;
    by = ((by % TAU) + TAU) % TAU;
    if (by > 5.4) by = 0;
    // Outside a pin the bulge unwinds the band, inside it winds it further.
    const off = g < 0 ? Math.min(by / 2, leg.lift) : -leg.lift;
    const on = g < 0 ? Math.min(by / 2, next.lift) : -next.lift;
    return { g, by, off, on };
  });
  const dots: Dot[] = [];
  legs.forEach((leg, i) => {
    const before = wraps[(i + n - 1) % n]!;
    const after = wraps[i]!;
    const from = leg.at + before.g * before.on;
    const to = leg.at - after.g * after.off;
    const ax = leg.a.x + Math.cos(from) * leg.ra;
    const ay = leg.a.y + Math.sin(from) * leg.ra;
    const bx = leg.b.x + Math.cos(to) * leg.rb;
    const by = leg.b.y + Math.sin(to) * leg.rb;
    const nx = Math.cos(leg.at);
    const ny = Math.sin(leg.at);
    const swing = leg.a.sway * clamp(leg.d / 160);
    const many = Math.max(6, Math.min(18, Math.round(leg.d / 14)));
    for (let s = 0; s <= many; s++) {
      const t = s / many;
      const o = -4 * leg.out * t * (1 - t) + Math.sin(Math.PI * t) * swing + Math.sin(TAU * t) * tremble;
      dots.push([mix(ax, bx, t) + nx * o, mix(ay, by, t) + ny * o]);
    }
    const r = Math.abs(leg.rb);
    if (r < 0.5) return;
    const round = after.by - after.off - after.on;
    const steps = Math.ceil(round * 7);
    const start = Math.atan2(Math.sin(to) * Math.sign(leg.rb), Math.cos(to) * Math.sign(leg.rb));
    for (let s = 1; s < steps; s++) {
      const a = start - after.g * round * (s / steps);
      dots.push([leg.b.x + Math.cos(a) * r, leg.b.y + Math.sin(a) * r]);
    }
  });
  return dots;
}

/** A line without corners through the middles of all its parts. */
export function pathOf(p: readonly Dot[], closed: boolean): string {
  if (p.length < 3) return "";
  const f = (n: number) => n.toFixed(1);
  const half = (a: Dot, b: Dot) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  let d = `M${closed ? half(p[0]!, p[1]!) : `${f(p[0]![0])} ${f(p[0]![1])}`}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i]![0])} ${f(p[i]![1])} ${half(p[i]!, p[i + 1]!)}`;
  const last = p[p.length - 1]!;
  return closed ? `${d}Q${f(last[0])} ${f(last[1])} ${half(last, p[0]!)}Q${f(p[0]![0])} ${f(p[0]![1])} ${half(p[0]!, p[1]!)}Z` : `${d}L${f(last[0])} ${f(last[1])}`;
}

const makePin = (p: Peg): Pin => ({ id: p.id, x: p.x, y: p.y, r: p.r, vx: 0, vy: 0, side: -1, sway: 0, speed: 0, mode: "on", f: 0.5, tx: p.x, ty: p.y, tr: p.r });
const longest = (pins: readonly Pin[]) => pins.reduce((most, p, i) => Math.max(most, Math.hypot(pins[(i + 1) % pins.length]!.x - p.x, pins[(i + 1) % pins.length]!.y - p.y)), 60);
const sideOf = (pins: readonly Pin[], i: number) => {
  const n = pins.length;
  return n < 3 || turnOf(pins[(i + n - 1) % n]!, pins[i]!, pins[(i + 1) % n]!) >= -1e-6 ? -1 : 1;
};

/** The band at rest around `pegs`, home first. */
export function restingLine(pegs: readonly Peg[], load: number): Dot[] {
  const pins = pegs.map(makePin);
  pins.forEach((p, i) => (p.side = sideOf(pins, i)));
  return bandLine(pins, bandWidth(load), bendFor(load, longest(pins)));
}

/** The longest run of `plan` the pins already follow in order: those stay on, the others leave the band. */
function keepers(ids: readonly (string | null)[], plan: readonly string[]): Set<number> {
  const at = ids.map((id) => (id === null ? -1 : plan.indexOf(id)));
  const best: { n: number; from: number }[] = [];
  let end = -1;
  at.forEach((p, i) => {
    best[i] = { n: p < 0 ? 0 : 1, from: -1 };
    if (p < 0) return;
    for (let j = 0; j < i; j++) if (at[j]! >= 0 && at[j]! < p && best[j]!.n + 1 > best[i]!.n) best[i] = { n: best[j]!.n + 1, from: j };
    if (end < 0 || best[i]!.n > best[end]!.n) end = i;
  });
  const out = new Set<number>();
  for (let i = end; i >= 0; i = best[i]!.from) out.add(i);
  return out;
}

/* ── Snapped ── */

interface Bead {
  x: number;
  y: number;
  px: number;
  py: number;
}
interface Rope {
  beads: Bead[];
  link: number;
  /** Seconds since it snapped, and time not yet stepped. */
  t: number;
  owed: number;
}
const BEADS = 84;
const TICK = 1 / 120;

/** The closed line, cut where it is nearest to `at`. Both ends whip away from the cut. */
function cutRope(line: readonly Dot[], at: Dot): Rope {
  const far = (p: Dot) => Math.hypot(p[0] - at[0], p[1] - at[1]);
  const cut = line.reduce((best, p, i) => (far(p) < far(line[best]!) ? i : best), 0);
  const loop = [...line.slice(cut), ...line.slice(0, cut)];
  const step = (i: number) => Math.hypot(loop[i]![0] - loop[i - 1]![0], loop[i]![1] - loop[i - 1]![1]) || 1e-6;
  let all = 0;
  for (let i = 1; i < loop.length; i++) all += step(i);
  const link = all / (BEADS - 1);
  const beads: Bead[] = [];
  let sum = 0;
  let next = 0;
  for (let i = 1; i < loop.length; i++) {
    const d = step(i);
    for (; next <= sum + d && beads.length < BEADS; next += link) {
      const t = (next - sum) / d;
      const x = mix(loop[i - 1]![0], loop[i]![0], t);
      const y = mix(loop[i - 1]![1], loop[i]![1], t);
      beads.push({ x, y, px: x, py: y });
    }
    sum += d;
  }
  const end = beads.length - 1;
  beads.forEach((b, i) => {
    const o = beads[i < beads.length / 2 ? Math.min(i + 8, end) : Math.max(i - 8, 0)]!;
    const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
    const force = Math.exp(-Math.min(i, end - i) / 10) * 4.4;
    b.px = b.x - ((o.x - b.x) / d) * force;
    b.py = b.y - ((o.y - b.y) / d) * force + 0.8;
  });
  return { beads, link, t: 0, owed: 0 };
}

/** It pulls itself short, curls and falls off the board. */
function stepRope(rope: Rope, dt: number) {
  const pull = (a: Bead, b: Bead, want: number, short: number, long: number) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const by = ((d - want) / d) * (d > want ? long : short);
    const mx = (b.x - a.x) * by;
    const my = (b.y - a.y) * by;
    a.x += mx;
    a.y += my;
    b.x -= mx;
    b.y -= my;
  };
  const p = rope.beads;
  // Slower for the first blink, so that one sees it go.
  rope.owed += dt * mix(0.35, 1, ease(clamp(rope.t / 0.25)));
  rope.t += dt;
  for (; rope.owed > TICK; rope.owed -= TICK) {
    const want = rope.link * mix(1, 0.45, ease(clamp(rope.t / 0.45)));
    for (const b of p) {
      const vx = (b.x - b.px) * 0.975;
      const vy = (b.y - b.py) * 0.982;
      b.px = b.x;
      b.py = b.y;
      b.x += vx;
      b.y += vy + 1450 * TICK * TICK;
    }
    for (let q = 0; q < 8; q++) {
      for (let i = 1; i < p.length; i++) pull(p[i - 1]!, p[i]!, want, 0.12, 0.45);
      // Rubber does not fold, it bends.
      for (let i = 4; i < p.length; i++) pull(p[i - 4]!, p[i]!, want * 3.5, 0.12, 0);
    }
  }
}

/* ── The band that moves ── */

export interface BandLayers {
  /** Drawn from the bottom up: shadow, edge, rubber, shine. */
  band: readonly (SVGPathElement | null)[];
  torn: readonly (SVGPathElement | null)[];
}

/** Widths of the layers as a share of the band's own. */
const LAYER = [1, 1, 0.76, 0.16];

export function createBand(layers: () => BandLayers, still: () => boolean) {
  let ring: Pin[] = [];
  let load = 0;
  let shown = -1;
  let rush = 0;
  let bend = 0;
  let strain = 0;
  let clock = 0;
  let line: Dot[] = [];
  let rope: Rope | null = null;
  /** Seconds until the new band leaves home, after the old one snapped. */
  let wait = 0;
  let tearing: { at: Dot; in: number } | null = null;
  let frame = 0;
  let last = 0;

  const solid = (from: number, way: 1 | -1) => {
    for (let q = 1; q <= ring.length; q++) {
      const p = ring[(from + way * q + ring.length * q) % ring.length]!;
      if (p.mode !== "free") return p;
    }
    return ring[0]!;
  };
  const stroke = (to: readonly (SVGPathElement | null)[], d: string, width: number, pale: number) => {
    to.forEach((path, i) => {
      if (!path) return;
      path.setAttribute("d", d);
      path.style.strokeWidth = (width * LAYER[i]!).toFixed(2);
      if (i === 2) path.style.setProperty("--su-loop-pale", `${Math.round(pale * 34)}%`);
    });
  };
  const paint = () => {
    const width = bandWidth(shown);
    const to = layers();
    if (wait > 0) {
      line = [];
      stroke(to.band, "", width, 0);
    } else {
      const shake = strain > 0.01 ? Math.sin(clock * 74) * 1.5 * strain : 0;
      line = bandLine(ring, width, bend, shake);
      stroke(to.band, pathOf(line, true), width, clamp((shown - 0.45) / 0.55));
    }
    stroke(to.torn, rope ? pathOf(rope.beads.map((b): Dot => [b.x, b.y]), false) : "", rope ? mix(width, 10, ease(clamp(rope.t / 0.4))) : 1, 0);
    for (const path of to.torn) if (path) path.style.opacity = rope ? String(clamp((1.25 - rope.t) / 0.3)) : "0";
  };
  /** Everything where it belongs, at once. */
  const settle = () => {
    ring = ring.filter((p) => p.mode !== "free");
    ring.forEach((p) => Object.assign(p, { x: p.tx, y: p.ty, r: p.tr, vx: 0, vy: 0, sway: 0, speed: 0 }));
    ring.forEach((p, i) => (p.side = sideOf(ring, i)));
    shown = load;
    rush = 0;
    bend = bendFor(load, longest(ring));
    [rope, wait, tearing, strain] = [null, 0, null, 0];
    paint();
  };

  const step = (dt: number): boolean => {
    const ms = dt * 1000;
    clock += dt;
    let busy = false;
    const l = stepSpring({ x: shown, v: rush }, load, ms, { stiffness: 150, damping: 24 });
    [shown, rush] = [l.x, l.v];
    if (Math.abs(load - shown) > 0.001 || Math.abs(rush) > 0.01) busy = true;
    else [shown, rush] = [load, 0];

    if (rope) {
      stepRope(rope, dt);
      busy = true;
      if (rope.t > 1.25) rope = null;
    }
    if (tearing) {
      busy = true;
      tearing.in -= dt;
      if (tearing.in <= 0) {
        const { at } = tearing;
        tearing = null;
        paint();
        strain = 0;
        if (line.length) rope = cutRope(line, at);
        ring = ring.filter((p) => p.id !== null && p.mode !== "free");
        const home = ring[0]!;
        // The new one comes out of home.
        ring.forEach((p, i) => i && Object.assign(p, { mode: "on", x: home.x + (p.tx - home.x) * 0.02, y: home.y + (p.ty - home.y) * 0.02, r: 2, vx: 0, vy: 0, sway: 0, speed: 0, side: -1 }));
        wait = 0.55;
      }
    }
    if (wait > 0) {
      wait -= dt;
      return true;
    }

    ring.forEach((p, i) => {
      if (p.mode === "free") {
        const a = solid(i, -1);
        const b = solid(i, 1);
        // Straight between its neighbours, on the side of them the band runs on.
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const ra = a.r * a.side;
        const rb = b.r * b.side;
        const [ex, ey] = d > 1 ? [(b.x - a.x) / d, (b.y - a.y) / d] : [0, 0];
        const out = mix(ra, rb, p.f);
        p.tx = d > 1 ? mix(a.x, b.x, p.f) - ey * out : a.x;
        p.ty = d > 1 ? mix(a.y, b.y, p.f) + ex * out : a.y;
        p.tr = 0;
      }
      const cfg = p.mode === "hand" ? HAND : p.mode === "free" ? FREE : ON;
      const x = stepSpring({ x: p.x, v: p.vx }, p.tx, ms, cfg);
      const y = stepSpring({ x: p.y, v: p.vy }, p.ty, ms, cfg);
      Object.assign(p, { x: x.x, vx: x.v, y: y.x, vy: y.v });
      p.r = mix(p.tr, p.r, Math.exp(-dt * 13));
      if (Math.abs(p.tr - p.r) < 0.05) p.r = p.tr;
      if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.1 || Math.abs(p.vx) + Math.abs(p.vy) > 2 || p.r !== p.tr) busy = true;
      else if (p.mode !== "free") Object.assign(p, { x: p.tx, y: p.ty, vx: 0, vy: 0 });
    });
    ring = ring.filter((p) => p.mode !== "free" || Math.hypot(p.tx - p.x, p.ty - p.y) > 0.8 || Math.hypot(p.vx, p.vy) > 24 || p.r > 0.4);

    // A pin on its way back into the line has no say in it: it goes by the sides of the others, and would chase itself.
    const held = ring.filter((p) => p.mode !== "free");
    ring.forEach((p, i) => {
      const want = p.mode === "free" ? -1 : sideOf(held, held.indexOf(p));
      p.side = Math.abs(want - p.side) < 0.004 ? want : mix(want, p.side, Math.exp(-dt * 13));
      if (p.side !== want) busy = true;
      // A pin that is pulled along makes the stretches beside it swing.
      const next = ring[(i + 1) % ring.length]!;
      const d = Math.hypot(next.x - p.x, next.y - p.y) || 1;
      const across = ((p.vx + next.vx) * -(next.y - p.y) + (p.vy + next.vy) * (next.x - p.x)) / d;
      const s = stepSpring({ x: p.sway, v: p.speed - across * dt * 1.6 }, 0, ms, { stiffness: mix(620, 1500, clamp(shown)), damping: 7 });
      [p.sway, p.speed] = [clamp(s.x, -16, 16), s.v];
      if (Math.abs(p.sway) > 0.05 || Math.abs(p.speed) > 2) busy = true;
      else [p.sway, p.speed] = [0, 0];
    });
    const goal = bendFor(shown, longest(ring));
    bend = mix(goal, bend, Math.exp(-dt * 12));
    if (Math.abs(goal - bend) > goal * 0.01 + 1e-7) busy = true;
    else bend = goal;
    if (strain > 0.01) busy = true;
    return busy;
  };
  const tick = (now: number) => {
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const busy = step(dt);
    paint();
    frame = busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!ring.length) return;
    if (still()) {
      const held = ring.find((p) => p.mode === "hand");
      if (!held) return settle();
      Object.assign(held, { x: held.tx, y: held.ty, r: held.tr });
      ring = ring.filter((p) => p.mode !== "free");
      ring.forEach((p, i) => (p.side = sideOf(ring, i)));
      [shown, bend] = [load, bendFor(load, longest(ring))];
      return paint();
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** The place on the band nearest to a point, in the gap after pin `i`. */
  const placeIn = (i: number, x: number, y: number) => {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    const f = d2 > 1 ? clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / d2, 0.06, 0.94) : 0.5;
    const near = line.reduce<Dot | null>((best, p) => (!best || Math.hypot(p[0] - x, p[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? p : best), null);
    return { f, at: near ?? ([mix(a.x, b.x, f), mix(a.y, b.y, f)] as Dot) };
  };
  /** Where in the ring the gap before stop `i` of the plan is. */
  const gapAt = (i: number) => {
    let seen = -1;
    for (let q = 0; q < ring.length; q++) if (ring[q]!.mode !== "free" && ring[q]!.id !== null && ++seen === i) return q;
    return ring.length - 1;
  };
  const insert = (gap: number, x: number, y: number, more: Partial<Pin>) => {
    const i = gapAt(gap);
    const { f, at } = placeIn(i, x, y);
    const pin: Pin = { id: null, x: at[0], y: at[1], r: 0, vx: 0, vy: 0, side: -1, sway: 0, speed: 0, mode: "hand", f, tx: x, ty: y, tr: 2, ...more };
    ring.splice(i + 1, 0, pin);
    pin.side = sideOf(ring, i + 1);
    return pin;
  };
  const letGo = (p: Pin) => {
    const i = ring.indexOf(p);
    const a = solid(i, -1);
    const b = solid(i, 1);
    const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    p.f = d2 > 1 ? clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / d2, 0.06, 0.94) : 0.5;
    p.id = null;
    p.mode = "free";
  };

  return {
    /** The band goes around these pegs, home first. Whatever changed moves there from where it is. */
    sync(pegs: readonly Peg[], nextLoad: number, instant = false) {
      load = nextLoad;
      if (!ring.length || instant) {
        ring = pegs.map(makePin);
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        return settle();
      }
      strain = 0;
      const plan = pegs.slice(1).map((p) => p.id);
      const keep = keepers(ring.map((p) => (p.mode === "free" || p.id === "" ? null : p.id)), plan);
      ring.forEach((p, i) => i && p.mode !== "free" && !keep.has(i) && letGo(p));
      pegs.forEach((peg, i) => {
        let pin = ring.find((p) => p.mode !== "free" && p.id === peg.id);
        if (!pin) pin = insert(i - 1, peg.x, peg.y, { id: peg.id });
        Object.assign(pin, { mode: "on", tx: peg.x, ty: peg.y, tr: peg.r });
      });
      wake();
    },
    /** Takes the band in the gap before stop `gap` of the plan. */
    grab(gap: number, x: number, y: number) {
      this.hurry();
      insert(gap, x, y, {});
      wake();
    },
    /** Takes it off a peg. */
    lift(id: string) {
      this.hurry();
      const pin = ring.find((p) => p.id === id && p.mode === "on");
      if (pin) Object.assign(pin, { mode: "hand", id: null });
      wake();
    },
    /** The hand is at x and y, or lays the band on `over`. A peg that is laid on again leaves its old place. */
    pull(x: number, y: number, over: Peg | null, nextLoad: number, tight: boolean) {
      const pin = ring.find((p) => p.mode === "hand");
      if (!pin) return;
      Object.assign(pin, over ? { tx: over.x, ty: over.y, tr: over.r } : { tx: x, ty: y, tr: 2 });
      load = nextLoad;
      strain = tight && !still() ? 1 : 0;
      wake();
    },
    /** The band stays on the peg it was laid on; `sync` then says whether that is the plan. */
    adopt(id: string) {
      const pin = ring.find((p) => p.mode === "hand");
      if (!pin) return;
      for (const p of ring) if (p.id === id) letGo(p);
      Object.assign(pin, { id, mode: "on" });
    },
    letGo() {
      const pin = ring.find((p) => p.mode === "hand");
      if (pin) letGo(pin);
      strain = 0;
      wake();
    },
    /** Reaches for a place from the gap before stop `gap`, and is too short. */
    reach(gap: number, peg: Peg) {
      if (still()) return;
      this.hurry();
      insert(gap, peg.x, peg.y, { tr: peg.r, mode: "on" });
      tearing = { at: [peg.x, peg.y], in: 0.24 };
      strain = 1;
      wake();
    },
    snap(x: number, y: number) {
      strain = 0;
      if (still()) return wake();
      tearing = { at: [x, y], in: 0 };
      wake();
    },
    /** Which gap of the plan the band is near a point in, or -1. */
    near(x: number, y: number, room: number): number {
      if (wait > 0 || tearing || !line.length) return -1;
      if (Math.min(...line.map((p) => Math.hypot(p[0] - x, p[1] - y))) > room) return -1;
      const pins = ring.filter((p) => p.mode !== "free" && p.id !== null);
      let best = -1;
      let least = Infinity;
      pins.forEach((a, i) => {
        const b = pins[(i + 1) % pins.length]!;
        const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
        const t = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / d2);
        const d = Math.hypot(x - mix(a.x, b.x, t), y - mix(a.y, b.y, t));
        if (d < least) [best, least] = [i, d];
      });
      return best;
    },
    /** A new wish ends the wait for the new band. */
    hurry() {
      if (tearing) {
        tearing = null;
        const pin = ring.find((p) => p.mode === "hand");
        if (pin) letGo(pin);
      }
      wait = 0;
      strain = 0;
      if (!line.length) line = bandLine(ring, bandWidth(shown), bend);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
export type Band = ReturnType<typeof createBand>;
