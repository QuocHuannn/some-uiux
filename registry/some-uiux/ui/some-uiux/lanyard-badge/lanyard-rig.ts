/** @registry part-of="lanyard-badge" */

/*
 * The hanging badge as a few points: a strap that can fold but not stretch, a clip at its end, and the badge as one
 * rigid arm below the clip. Turning (yaw, pitch) is a pair of springs on top. No DOM here: the component feeds it the
 * pointer and draws what comes out. Distances in px, time in seconds, the origin is where the strap is hung.
 */

export const NODES = 11;
const CLIP = NODES - 1;
const BOB = NODES;
const STEP = 1 / 240;
const PASSES = 14;
const GRAVITY = 2600;
/** How far a hard pull gets past a taut strap, px. */
const GIVE = 12;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors)
// packages/antics/src/components/lanyard-id-badge/index.tsx at eaecc2e. Rewritten for some-uiux.
export class LanyardRig {
  readonly x = new Float64Array(NODES + 1);
  readonly y = new Float64Array(NODES + 1);
  private ox = new Float64Array(NODES + 1);
  private oy = new Float64Array(NODES + 1);
  private length = 0;
  private arm = 0;
  private left = 0;
  private last = 0;
  /** Speed of the fastest point, px/s. */
  speed = 0;
  yaw = 0;
  pitch = 0;
  private dyaw = 0;
  private dpitch = 0;
  /** Hangs straight and flat: nothing to turn or lean. */
  still = true;
  /** Half turns so far: odd shows the back. */
  turns = 0;
  /** Where the badge is held (across from the middle, down from the clip) and where the pointer is. */
  hold: { across: number; down: number; x: number; y: number; vx: number } | null = null;
  /** The pointer resting over the badge, -0.5 to 0.5 from its middle: the badge leans to it. */
  over: { x: number; y: number } | null = null;

  /** Hangs it straight, at rest. */
  lay(length: number, arm: number) {
    this.length = length;
    this.arm = arm;
    for (let i = 0; i <= BOB; i++) {
      this.x[i] = this.ox[i] = 0;
      this.y[i] = this.oy[i] = i === BOB ? length + arm : (i / CLIP) * length;
    }
    this.speed = 0;
    this.still = true;
  }

  /** The badge got taller or shorter: at rest it hangs anew, in motion the arm alone changes. */
  fit(arm: number) {
    if (this.still) this.lay(this.length, arm);
    else this.arm = arm;
  }

  /** Sideways push on the badge, px/s. */
  push(vx: number) {
    this.ox[BOB] = this.ox[BOB]! - vx * STEP;
    this.ox[CLIP] = this.ox[CLIP]! - vx * 0.6 * STEP;
  }

  /** The angle the badge hangs at, clockwise positive as CSS rotates. */
  get tilt() {
    return Math.atan2(this.x[CLIP]! - this.x[BOB]!, this.y[BOB]! - this.y[CLIP]!);
  }

  /** Puts the turn where it belongs at once. */
  settleTurn() {
    this.yaw = this.turns * Math.PI;
    this.pitch = this.dyaw = this.dpitch = 0;
  }

  /** Where the badge was taken: the pointer in rig px. */
  take(x: number, y: number) {
    const a = this.tilt;
    const dx = x - this.x[CLIP]!;
    const dy = y - this.y[CLIP]!;
    this.hold = { across: dx * Math.cos(a) + dy * Math.sin(a), down: dy * Math.cos(a) - dx * Math.sin(a), x, y, vx: 0 };
  }

  /** Moves on by `dt` and says whether anything still moves. */
  advance(dt: number): boolean {
    this.left = Math.min(this.left + dt, 0.05);
    let moved = 0;
    while (this.left >= STEP) {
      this.left -= STEP;
      moved = Math.max(moved, this.sub());
    }
    if (moved) this.speed = moved / STEP;
    const target = this.turns * Math.PI + (this.over && !this.hold ? this.over.x * 0.6 : clamp(this.hold ? this.hold.vx * 0.0006 : ((this.x[BOB]! - this.ox[BOB]!) / STEP) * 0.0009, -0.65, 0.65));
    const lean = this.over && !this.hold ? -this.over.y * 0.4 : 0;
    const busy = !!this.hold || this.speed > 1.6 || Math.abs(this.dyaw) + Math.abs(this.dpitch) > 0.02 || Math.abs(target - this.yaw) + Math.abs(lean - this.pitch) > 0.004;
    this.still = !busy && !this.over;
    if (this.still) {
      this.lay(this.length, this.arm);
      this.settleTurn();
    }
    return busy;
  }

  private sub(): number {
    const { x, y, ox, oy, hold } = this;
    // Small swings die out sooner than big ones, so it does not tick on for ever.
    const keep = Math.exp(-STEP * (hold ? 5 : 1.4 + 3.6 * Math.max(0, 1 - this.last / 260)));
    const cap = (hold ? 1500 : 900) * STEP;
    for (let i = 1; i <= BOB; i++) {
      const vx = clamp((x[i]! - ox[i]!) * keep, -cap, cap);
      const vy = clamp((y[i]! - oy[i]!) * keep, -cap, cap);
      ox[i] = x[i]!;
      oy[i] = y[i]!;
      x[i] = x[i]! + vx;
      y[i] = y[i]! + vy + GRAVITY * STEP * STEP;
    }
    const seg = this.length / CLIP;
    let [hx, hy] = [0, 0];
    if (hold) {
      // The hand gets no further than the strap lets it, but for a little give: past that the badge stays behind.
      const reach = this.length + Math.hypot(hold.across, hold.down);
      const d = Math.hypot(hold.x, hold.y);
      const k = d > reach ? (reach + GIVE * (1 - Math.exp((reach - d) / 60))) / d : 1;
      hx = hold.x * k;
      hy = hold.y * k;
    }
    for (let pass = 0; pass < PASSES; pass++) {
      if (hold) {
        // The clip and the badge's weight move together, so the spot under the pointer stays under it.
        const ax = (x[BOB]! - x[CLIP]!) / this.arm;
        const ay = (y[BOB]! - y[CLIP]!) / this.arm;
        const f = clamp(hold.down / this.arm, 0, 1.6);
        const u = 0.5 / ((1 - f) * (1 - f) + f * f);
        const ex = (hx - (x[CLIP]! + ax * hold.down + ay * hold.across)) * u;
        const ey = (hy - (y[CLIP]! + ay * hold.down - ax * hold.across)) * u;
        x[CLIP] = x[CLIP]! + ex * (1 - f);
        y[CLIP] = y[CLIP]! + ey * (1 - f);
        x[BOB] = x[BOB]! + ex * f;
        y[BOB] = y[BOB]! + ey * f;
      }
      for (let i = CLIP; i >= 0; i--) {
        const rest = i === CLIP ? this.arm : seg;
        const dx = x[i + 1]! - x[i]!;
        const dy = y[i + 1]! - y[i]!;
        const d = Math.hypot(dx, dy) || 1;
        // The strap folds but does not push; the badge is rigid.
        if (i < CLIP && d < rest) continue;
        const a = i === 0 ? 0 : i === CLIP ? 0.75 : 0.5;
        const b = i === 0 ? 1 : i === CLIP ? 0.25 : i === CLIP - 1 ? 0.2 : 0.5;
        const e = (d - rest) / d / (a + b);
        x[i] = x[i]! + dx * e * a;
        y[i] = y[i]! + dy * e * a;
        x[i + 1] = x[i + 1]! - dx * e * b;
        y[i + 1] = y[i + 1]! - dy * e * b;
      }
      // It hangs from the top edge: the clip does not go over it.
      if (y[CLIP]! < 34) y[CLIP] = 34;
    }
    let fast = 0;
    for (let i = 1; i <= BOB; i++) fast = Math.max(fast, Math.abs(x[i]! - ox[i]!) + Math.abs(y[i]! - oy[i]!));
    this.last = fast / STEP;

    // It lags behind when moved sideways and leans to a pointer over it.
    const over = hold ? null : this.over;
    const yaw = this.turns * Math.PI + (over ? over.x * 0.6 : clamp(hold ? hold.vx * 0.0006 : ((x[BOB]! - ox[BOB]!) / STEP) * 0.0009, -0.65, 0.65));
    const pitch = over ? -over.y * 0.4 : 0;
    this.dyaw += ((yaw - this.yaw) * 78 - this.dyaw * 9) * STEP;
    this.dpitch += ((pitch - this.pitch) * 110 - this.dpitch * 13) * STEP;
    this.yaw += this.dyaw * STEP;
    this.pitch += this.dpitch * STEP;
    return fast;
  }
}

/** Length of the metal above the clip point: the strap ends there. */
export const METAL = 34;
const f = (n: number) => n.toFixed(2);

/** The way the strap leaves the clip (a unit vector up along it). */
export function strapEnd(x: ArrayLike<number>, y: ArrayLike<number>, length: number): { dx: number; dy: number; last: number } {
  const last = Math.max(1, CLIP - Math.ceil(METAL / (length / CLIP)));
  const dx = x[last]! - x[CLIP]!;
  const dy = y[last]! - y[CLIP]!;
  const d = Math.hypot(dx, dy) || 1;
  return { dx: dx / d, dy: dy / d, last };
}

/** One half of the loop as an SVG path, from the top edge to the crimp. */
export function strapPath(x: ArrayLike<number>, y: ArrayLike<number>, length: number, side: -1 | 1, spread: number): string {
  const { dx, dy, last } = strapEnd(x, y, length);
  const at = (i: number) => x[i]! + side * spread * Math.pow(1 - i / (last + 1), 1.15);
  const ex = x[CLIP]! + dx * METAL;
  const ey = y[CLIP]! + dy * METAL;
  let d = `M${f(at(0) + (at(0) - at(1)) * 0.6)} ${f(y[0]! - (y[1]! - y[0]!) * 0.6)}L${f(at(0))} ${f(y[0]!)}`;
  for (let i = 1; i < last; i++) d += `Q${f(at(i))} ${f(y[i]!)} ${f((at(i) + at(i + 1)) / 2)} ${f((y[i]! + y[i + 1]!) / 2)}`;
  return `${d}Q${f(at(last))} ${f(y[last]!)} ${f(ex)} ${f(ey)}`;
}

/** The strap hanging straight, for the first paint. */
export function restingNodes(length: number): { x: number[]; y: number[] } {
  return { x: Array.from({ length: NODES + 1 }, () => 0), y: Array.from({ length: NODES + 1 }, (_, i) => (i / CLIP) * length) };
}

export const CLIP_NODE = CLIP;
