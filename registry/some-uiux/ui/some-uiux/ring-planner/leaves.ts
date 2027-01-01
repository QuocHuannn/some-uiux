/* The leaves that are in the air: how each of them bends over the rings, and how it follows a hand or falls.
   Left and right are meant here as in a book that opens to the left. In one that opens to the right everything is the other
   way round: only where a leaf is drawn (`side`) and where the hand is taken from know about it. */

import { stepSpring } from "@/lib/some-uiux/motion";

export interface Leaf {
  /** The day on its front and the day on its back. */
  a: string;
  b: string;
  /** 0 lies on the right, 1 on the left. */
  turn: number;
  speed: number;
  /** How far the free edge is ahead of the bound one (1) or behind it (-1). */
  bend: number;
  bendSpeed: number;
  /** Seconds before it starts, when several go one after the other. */
  delay: number;
  /** It has not been free to rise since it was put there. */
  lies: boolean;
}
export interface LeafParts {
  strips: { root: HTMLElement; front: HTMLElement[]; back: HTMLElement[] }[];
}
export interface BookSize {
  width: number;
  height: number;
  /** How tall the binder is going to be. */
  full: number;
  /** One page is seen: the eye is over it, not over the rings. */
  single: boolean;
  /** 1, or -1 for a book that is bound on the other side, on pages that run from right to left. */
  side: 1 | -1;
}

/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/ring-planner/{leaf-engine,use-leaf-turns}.ts at 00caacd: a leaf
   as flat strips along a bent line, the bend that runs ahead of or behind the turn, and a row of leaves between days of which each
   can be caught or sent back. Rewritten for some-uiux without a motion library: one lean per hand, springs of the kit, strips that
   are copies of a page drawn once. */

export const STRIPS = 13;
/** The part of the paper the rings hold stays flat. */
export const BOUND = 34;
export const DEPTH = 3000;
/** What is empty on a page: along its outer edge, and below its last line. */
const MARGIN = 20;
const FOOT = 24;
const LIGHT_X = -0.35;
const LIGHT_Z = 0.94;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const leafKey = (a: string, b: string) => `${a}>${b}`;
/** Where the strips begin and end, from the rings outwards. */
export const stripEdges = (width: number) => [0, ...Array.from({ length: STRIPS }, (_, i) => BOUND + ((width - BOUND) * i) / (STRIPS - 1))];

/** The leaf seen from its lower edge: a line that starts at the rings. */
function curve(edges: readonly number[], width: number, turn: number, lean: number) {
  const points = [{ x: 0, z: 0 }];
  const turns: number[] = [];
  let [x, z] = [0, 0];
  for (let i = 1; i < edges.length; i++) {
    const [from, to] = [edges[i - 1]!, edges[i]!];
    const reach = clamp(((from + to) / 2 - BOUND) / (width - BOUND), 0, 1);
    const t = clamp(turn + lean * 0.35 * reach ** 1.25 * Math.sin(Math.PI * turn), 0, 1);
    x += (to - from) * Math.cos(Math.PI * t);
    z += (to - from) * Math.sin(Math.PI * t);
    points.push({ x, z });
    turns.push(t);
  }
  return { points, turns };
}
/** How dark a face is that is turned this far, with the light from the upper left. */
const shade = (turn: number, back: boolean) => {
  const a = Math.PI * turn;
  const light = (back ? -1 : 1) * (Math.cos(a) * LIGHT_Z - Math.sin(a) * LIGHT_X);
  return clamp((LIGHT_Z - light) * (back ? 0.17 : 0.27), 0, 0.3);
};
/** Two layers, one even and one that grows to one side, so that no edge shows between strips. */
const paintShade = ([flat, slope]: readonly HTMLElement[], from: number, to: number) => {
  if (!flat || !slope) return;
  const low = Math.min(from, to);
  flat.style.opacity = low.toFixed(3);
  slope.style.opacity = ((Math.max(from, to) - low) / (1 - low)).toFixed(3);
  slope.style.transform = to > from ? "none" : "scaleX(-1)";
};

export interface LeafLayers {
  /** Shadows on the pages that lie still. */
  left: HTMLElement | null;
  right: HTMLElement | null;
}

export function createLeaves(layers: () => LeafLayers, onSettle: (from: string, to: string) => void) {
  const parts = new Map<string, LeafParts>();
  let leaves: Leaf[] = [];
  let size: BookSize = { width: 400, height: 600, full: 0, single: false, side: 1 };
  let edges = stripEdges(size.width);
  let goal = "";
  let ends = ["", ""];
  let held: { key: string; arm: number; x: number; way: 1 | -1 } | null = null;
  let [lean, leanGoal] = [0, 0];
  let frame = 0;
  let last = 0;
  /** Frames that count as short ones: putting a leaf on the page takes long, and it would start with a jump. */
  let heavy = 0;

  const paint = () => {
    const { side } = size;
    let far = -size.width;
    let farUp = 0;
    let near = size.width;
    let nearUp = 0;
    leaves.forEach((leaf, n) => {
      const target = parts.get(leafKey(leaf.a, leaf.b));
      const top = curve(edges, size.width, leaf.turn, leaf.bend - lean);
      const bottom = curve(edges, size.width, leaf.turn, leaf.bend + lean);
      // Leaves that lie on each other keep a hair of air between them.
      const lift = 0.5 + (leaves.length - n) * 0.5 * (1 - leaf.turn) + n * 0.5 * leaf.turn;
      let before = 0;
      target?.strips.forEach((strip, i) => {
        const wide = edges[i + 1]! - edges[i]!;
        const [p, q, r, s] = [top.points[i]!, top.points[i + 1]!, bottom.points[i]!, bottom.points[i + 1]!];
        const ux = (q.x - p.x + s.x - r.x) / (2 * wide);
        const uz = (q.z - p.z + s.z - r.z) / (2 * wide);
        const vx = (r.x - p.x + s.x - q.x) / (2 * size.height);
        const vz = (r.z - p.z + s.z - q.z) / (2 * size.height);
        const x = (p.x + q.x + r.x + s.x) / 4 - (ux * wide + vx * size.height) / 2;
        const z = (p.z + q.z + r.z + s.z) / 4 - (uz * wide + vz * size.height) / 2 + lift;
        strip.root.style.transform = `matrix3d(${[ux, 0, uz * side, 0, vx * side, 1, vz, 0, -uz * side, 0, ux, 0, x * side, 0, z, 1].map((v) => v.toFixed(5)).join()})`;
        const t = (top.turns[i]! + bottom.turns[i]!) / 2;
        const next = ((top.turns[i + 1] ?? t) + (bottom.turns[i + 1] ?? t)) / 2;
        const [from, to] = [i ? (before + t) / 2 : t, (t + next) / 2];
        paintShade(strip.front, shade(from, false), shade(to, false));
        paintShade(strip.back, shade(from, true), shade(to, true));
        // Seen as one page, a leaf that has gone over lies beside the binder: it is gone before it gets there.
        const back = strip.back[0]?.parentElement;
        if (back) back.style.opacity = size.single ? clamp((1 - leaf.turn) / 0.25, 0, 1).toFixed(3) : "";
        before = t;
      });
      const tip = bottom.points[bottom.points.length - 1]!;
      if (n === leaves.length - 1) [far, farUp] = [tip.x, tip.z];
      if (n === 0) [near, nearUp] = [tip.x, tip.z];
    });
    const { left, right } = layers();
    const soft = (up: number) => (clamp(up / 60, 0, 1) * (1 - 0.35 * clamp(up / size.width, 0, 1))).toFixed(3);
    if (right) {
      right.style.transform = `scaleX(${clamp((far + farUp * 0.6) / size.width, 0, 1.02).toFixed(4)})`;
      right.style.opacity = leaves.length ? soft(farUp) : "0";
    }
    if (left) {
      left.style.transform = `scaleX(${clamp((nearUp * 0.12 - near) / size.width, 0, 1).toFixed(4)})`;
      left.style.opacity = leaves.length ? soft(nearUp) : "0";
    }
  };

  /** Where on the screen a place `arm` from the rings is, for a leaf turned this far. */
  const seenAt = (leaf: Leaf, turn: number, arm: number) => {
    const { points } = curve(edges, size.width, turn, leaf.bend);
    let i = edges.findIndex((e) => e >= arm);
    if (i < 1) i = edges.length - 1;
    const k = clamp((arm - edges[i - 1]!) / (edges[i]! - edges[i - 1]!), 0, 1);
    const [p, q] = [points[i - 1]!, points[i]!];
    const x = p.x + (q.x - p.x) * k;
    const z = p.z + (q.z - p.z) * k;
    const eye = size.single ? size.width / 2 : 0;
    return eye + ((x - eye) * DEPTH) / (DEPTH - z);
  };
  const turnFor = (leaf: Leaf, arm: number, x: number) => {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (seenAt(leaf, mid, arm) > x) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  const step = (dt: number) => {
    const ms = dt * 1000;
    lean += (leanGoal - lean) * (1 - Math.exp(-dt * 9));
    leaves.forEach((leaf, i) => {
      const inHand = held?.key === leafKey(leaf.a, leaf.b);
      const target = leaf.b <= goal ? 1 : 0;
      const before = leaf.turn;
      const thrown = leaf.speed;
      if (inHand && held) {
        leaf.turn += (turnFor(leaf, held.arm, held.x) - leaf.turn) * (1 - Math.exp(-dt * 34));
        leaf.speed += ((leaf.turn - before) / dt - leaf.speed) * 0.3;
      } else if (leaf.delay > 0) leaf.delay -= dt;
      else {
        // Slow to lift, then the air carries it: the pull grows with the way it has gone.
        const gone = 1 - Math.abs(target - leaf.turn);
        const s = stepSpring({ x: leaf.turn, v: leaf.speed }, target, ms, { stiffness: 46 * clamp(0.36 + gone * 1.5, 0.36, 1), damping: 11.2 });
        [leaf.turn, leaf.speed] = [s.x, s.v];
        if (leaf.turn <= 0 || leaf.turn >= 1 || (Math.abs(target - leaf.turn) < 0.0015 && Math.abs(leaf.speed) < 0.04)) {
          leaf.turn = Math.abs(target - leaf.turn) < 0.5 ? target : clamp(leaf.turn, 0, 1);
          leaf.speed = 0;
        }
      }
      // Paper does not go through paper.
      const above = leaves[i - 1];
      if (above && leaf.turn > above.turn) leaf.turn = above.turn;
      // While the binder grows, a leaf uncovers no more than the margin of the page below: the words there have no paper yet.
      if (leaf.lies && size.full - size.height > FOOT) {
        const edge = size.width - MARGIN;
        const free = leaf.turn;
        leaf.turn = free < 0.5 ? Math.min(free, turnFor(leaf, size.width, edge)) : Math.max(free, turnFor(leaf, size.width, -edge));
        // It loses no speed by that: a leaf that was thrown flies on as it was thrown.
        if (leaf.turn !== free && Math.abs(thrown) > Math.abs(leaf.speed)) leaf.speed = thrown;
      } else leaf.lies = false;
      const way = inHand && held ? held.way : target ? 1 : -1;
      const progress = way > 0 ? leaf.turn : 1 - leaf.turn;
      // Lifted by its free edge it leads; let go it is held back by the air.
      const want = way * (inHand ? 1 : Math.cos(Math.PI * Math.min(1, progress * 1.15)) * 0.95);
      const b = stepSpring({ x: leaf.bend, v: leaf.bendSpeed }, want, ms, { stiffness: 150, damping: 17 });
      [leaf.bend, leaf.bendSpeed] = [b.x, b.v];
    });
  };
  const settle = () => {
    if (held || !leaves.length) return;
    const from = leaves.findIndex((l) => !(l.turn === 1 && l.b <= goal));
    if (from < 0) return onSettle(goal, goal);
    let to = leaves.length - 1;
    while (to >= 0 && leaves[to]!.turn === 0 && leaves[to]!.b > goal) to--;
    if (to < from) return onSettle(goal, goal);
    if (from > 0 || to < leaves.length - 1) onSettle(leaves[from]!.a, leaves[to]!.b);
  };
  const loop = (now: number) => {
    const dt = clamp((now - last) / 1000, 0.001, heavy ? 1 / 60 : 0.08);
    if (heavy) heavy--;
    last = now;
    const parts_ = Math.ceil(dt * 120);
    for (let i = 0; i < parts_; i++) step(dt / parts_);
    paint();
    frame = leaves.length ? requestAnimationFrame(loop) : 0;
    settle();
  };
  const wake = () => {
    if (frame || !leaves.length) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  return {
    register(key: string, node: LeafParts | null) {
      if (node) parts.set(key, node);
      else parts.delete(key);
    },
    resize(next: Partial<BookSize>) {
      const was = size;
      size = { ...was, ...next };
      if (size.width !== was.width) edges = stripEdges(size.width);
      // While the binder grows, the next frame draws the leaves anyway.
      if (leaves.length && (size.width !== was.width || size.single !== was.single || size.side !== was.side)) paint();
    },
    /** The leaves between these days, in order. All up to `target` are to lie on the left. */
    sync(chain: readonly string[], target: string) {
      const moved = goal !== target;
      goal = target;
      const known = leaves;
      let fresh = 0;
      const count = chain.length - 1;
      leaves = chain.slice(1).map((b, i): Leaf => {
        const a = chain[i]!;
        const old = known.find((l) => l.a === a && l.b === b);
        if (old) return old;
        heavy = 2;
        const waits = !ends[1] || a >= ends[1];
        const order = waits ? fresh++ : count - 1 - i;
        return { a, b, turn: waits ? 0 : 1, speed: 0, bend: 0, bendSpeed: 0, delay: moved ? order * 0.085 : 0, lies: true };
      });
      ends = [chain[0]!, chain[chain.length - 1]!];
      paint();
      if (leaves.length) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      settle();
    },
    /** A hand takes the leaf at `arm` from the rings and holds it at `x`. */
    grab(key: string, arm: number, x: number, way: 1 | -1) {
      held = { key, arm: clamp(arm, size.width * 0.3, size.width), x, way };
      wake();
    },
    /** The leaf in the air that is nearest to the hand. */
    catch(x: number): string | null {
      let best: Leaf | null = null;
      let least = Infinity;
      for (const l of leaves) {
        const d = Math.abs(seenAt(l, l.turn, size.width * 0.9) - x);
        if (d < least) [best, least] = [l, d];
      }
      if (!best) return null;
      const key = leafKey(best.a, best.b);
      held = { key, arm: size.width * 0.9, x: seenAt(best, best.turn, size.width * 0.9), way: best.b <= goal ? 1 : -1 };
      return key;
    },
    pull(by: number, tilt: number) {
      if (!held) return;
      held.x += by;
      if (Math.abs(by) > 0.5) held.way = by < 0 ? 1 : -1;
      leanGoal = tilt;
    },
    /** Lets go. Says the day the leaf falls to, or null when there was none in the hand. `velocity` is in px per second. */
    release(velocity: number): string | null {
      const leaf = leaves.find((l) => held?.key === leafKey(l.a, l.b));
      const way = held?.way ?? 1;
      // A leaf that is still kept down is judged by where the hand has gone.
      const turn = leaf && held && leaf.lies ? turnFor(leaf, held.arm, held.x) : leaf?.turn;
      held = null;
      leanGoal = 0;
      if (!leaf || turn === undefined) return null;
      const thrown = -velocity / size.width;
      leaf.speed = clamp(thrown * 0.6, -4, 4);
      wake();
      // Lifted well off the page is enough when that is where it was going. On one page the hand never sees more than half a turn.
      const enough = size.single ? 0.2 : 0.32;
      return turn + clamp(thrown * 0.3, -0.7, 0.7) > (way > 0 ? enough : 1 - enough) ? leaf.b : leaf.a;
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    /** Development remounts effects: go on where it stopped. */
    wake,
  };
}
export type Leaves = ReturnType<typeof createLeaves>;

/** The days shown on the way to `to`: a jump turns up to three leaves, not one for every day. */
export function chainTo(chain: readonly string[], to: string, between: (from: string, to: string, share: number) => string): string[] {
  if (chain.includes(to)) return [...chain];
  const first = chain[0]!;
  const end = chain[chain.length - 1]!;
  if (chain.length > 5 || (to > first && to < end)) return [to];
  const steps = chain.length > 1 ? [] : [1 / 3, 2 / 3];
  if (to > end) return [...new Set([...chain, ...steps.map((s) => between(end, to, s)), to])];
  return [...new Set([to, ...steps.map((s) => between(to, first, s)), ...chain])];
}
