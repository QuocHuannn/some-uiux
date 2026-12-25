/**
 * The physics behind PullCord, pure and framework-free. Units are metres, newtons, kelvin and seconds; positions are
 * measured from the ceiling pivot, x right and y down.
 *
 * 1. The switch: a plunger inside the lamp that travels `travel`. Its latch trips at `click` (the lamp toggles) and
 *    re-arms below `reset`. While armed the force rises with a detent bump just before the trip; once tripped the
 *    over-centre spring lets go and the force drops, which is the snap the hand feels.
 * 2. The cord: a chain of stiff, tension-only springs under gravity hanging from the plunger, stepped finely enough that
 *    a 3 mm cord does not stretch like rubber. A hand is a capped stiff spring to one node, so under load the acorn lags
 *    the pointer and catches up at the snap.
 * 3. The lamp: a damped pendulum, pulled at the cord's anchor, so a tug tilts it and a release sets it swaying.
 * 4. The filament: electrical heating against T⁴ radiation. It heats in about 130 ms and cools fast at first, then
 *    lingers as a dull red ember; its colour is the blackbody colour of its temperature.
 */

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* Adapted from cipriantitire/tactile-ui-free (MIT, © 2026 Ciprian Titire) pull-cord/pull-cord.mjs @0774661:
   the switch, the cord rig, the pendulum and the filament, in TypeScript, for the dome lamp only. */

export const SWITCH = { travel: 0.014, click: 0.009, reset: 0.0035, preload: 1.2, rate: 500, bump: 3, bumpAt: 0.78, bumpWidth: 0.3, after: 0.35, mass: 0.004, damping: 1.4 } as const;

/** The force the switch pushes back with at extension `e`. */
export function switchForce(e: number, armed: boolean): number {
  const sw = SWITCH;
  if (e <= 0) return sw.preload;
  if (!armed) return sw.preload + sw.rate * sw.after * e;
  const c = sw.click * sw.bumpAt;
  const w = sw.click * sw.bumpWidth;
  return sw.preload + sw.rate * e + sw.bump * Math.exp(-(((e - c) / w) ** 2));
}

/** The dome pendant in its own frame (x right, y down from where the cable enters the top). */
export const DOME = { left: 0.143, right: 0.143, bottom: 0.19, rim: 0.155, R: 0.14, bulb: 0.105, anchor: [0.056, 0.153] as const, cord: 0.18, mass: 1.1, cm: 0.09 };
export const BULB = { neck: 0.0135, R: 0.03, centre: 0.05 };
export const ACORN = { len: 0.04, r: 0.0088, mass: 0.016 };
export const CANOPY = { r: 0.04, h: 0.02 };

export const RIG = { segments: 12, nodeMass: 0.0008, ks: 40000, slack: 0.02, kd: 1.2, air: 4, g: 9.81, subStep: 1 / 16000, maxStep: 1 / 30, hand: 800, handMax: 12, handZeta: 0.8, swayZeta: 0.3, minPendulum: 0.6 };

export interface Rig {
  N: number;
  Ls: number;
  seg: number;
  L: number;
  I: number;
  cTheta: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  m: Float64Array;
  fx: Float64Array;
  fy: Float64Array;
  theta: number;
  omega: number;
  e: number;
  ev: number;
  armed: boolean;
}

export interface Hand {
  node: number;
  x: number;
  y: number;
}

/** A rig at rest: the cord hanging straight from the anchor, the switch seated and armed, the lamp plumb. `Ls` is the cable from the ceiling to the lamp. */
export function makeRig(Ls: number, cord: number = DOME.cord): Rig {
  const N = RIG.segments;
  const n = N + 1; // node 0 is the anchor on the lamp, N the acorn
  const L = Math.max(RIG.minPendulum, Ls + DOME.cm);
  const I = DOME.mass * L * L;
  const r: Rig = {
    N,
    Ls,
    seg: cord / N,
    L,
    I,
    cTheta: 2 * RIG.swayZeta * Math.sqrt(DOME.mass * RIG.g * L * I),
    x: new Float64Array(n),
    y: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    m: new Float64Array(n),
    fx: new Float64Array(n),
    fy: new Float64Array(n),
    theta: 0,
    omega: 0,
    e: 0,
    ev: 0,
    armed: true,
  };
  for (let i = 1; i <= N; i++) r.m[i] = i === N ? ACORN.mass : RIG.nodeMass;
  const [ax, ay] = lampPoint(r, DOME.anchor[0], DOME.anchor[1]);
  for (let i = 0; i <= N; i++) {
    r.x[i] = ax;
    r.y[i] = ay + i * r.seg;
  }
  return r;
}

/** A point of the lamp's own frame, in the room, for the lamp's current angle. */
export function lampPoint(r: Pick<Rig, "Ls" | "theta">, lx: number, ly: number, theta = r.theta): [number, number] {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const d = r.Ls + ly;
  return [d * s + lx * c, d * c - lx * s];
}

function substep(r: Rig, h: number, hand: Hand | null, events: ("click" | "reset")[]) {
  const { N, x, y, vx, vy, m, fx, fy } = r;
  const sw = SWITCH;
  const s = Math.sin(r.theta);
  const c = Math.cos(r.theta);
  const [lax, lay] = DOME.anchor;
  const d = r.Ls + lay;
  // The anchor rides on the lamp: position and velocity from the pendulum.
  const dAx = d * c - lax * s;
  const dAy = -d * s - lax * c;
  x[0] = d * s + lax * c;
  y[0] = d * c - lax * s;
  vx[0] = dAx * r.omega;
  vy[0] = dAy * r.omega;

  for (let i = 1; i <= N; i++) {
    fx[i] = -RIG.air * m[i] * vx[i];
    fy[i] = m[i] * RIG.g - RIG.air * m[i] * vy[i];
  }
  // A cord pulls hard and barely pushes back: stiff in tension, soft in compression, damped either way.
  let T0 = 0;
  let t0x = 0;
  let t0y = 1;
  for (let k = 0; k < N; k++) {
    const dx = x[k + 1] - x[k];
    const dy = y[k + 1] - y[k];
    const L = Math.hypot(dx, dy) || 1e-9;
    const rest = r.seg + (k === 0 ? r.e : 0);
    const ux = dx / L;
    const uy = dy / L;
    const rv = (vx[k + 1] - vx[k]) * ux + (vy[k + 1] - vy[k]) * uy;
    const stretch = L - rest;
    const f = (stretch > 0 ? RIG.ks : RIG.ks * RIG.slack) * stretch + RIG.kd * rv;
    if (k > 0) {
      fx[k] += f * ux;
      fy[k] += f * uy;
    }
    fx[k + 1] -= f * ux;
    fy[k + 1] -= f * uy;
    if (k === 0) {
      T0 = Math.max(0, f);
      t0x = ux;
      t0y = uy;
    }
  }
  if (hand && hand.node >= 1 && hand.node <= N) {
    const j = hand.node;
    let hx = RIG.hand * (hand.x - x[j]);
    let hy = RIG.hand * (hand.y - y[j]);
    const F = Math.hypot(hx, hy);
    if (F > RIG.handMax) {
      hx *= RIG.handMax / F;
      hy *= RIG.handMax / F;
    }
    const ch = 2 * RIG.handZeta * Math.sqrt(RIG.hand * m[j]);
    fx[j] += hx - ch * vx[j];
    fy[j] += hy - ch * vy[j];
  }
  for (let i = 1; i <= N; i++) {
    vx[i] += (fx[i] / m[i]) * h;
    vy[i] += (fy[i] / m[i]) * h;
    x[i] += vx[i] * h;
    y[i] += vy[i] * h;
  }
  // The plunger: pulled by the cord's tension, pushed back by the switch.
  r.ev += ((T0 - switchForce(r.e, r.armed) - sw.damping * r.ev) / sw.mass) * h;
  r.e += r.ev * h;
  if (r.e < 0) {
    r.e = 0;
    if (r.ev < 0) r.ev = 0;
  }
  if (r.e > sw.travel) {
    r.e = sw.travel;
    if (r.ev > 0) r.ev = 0;
  }
  if (r.armed && r.e >= sw.click) {
    r.armed = false;
    events.push("click");
  } else if (!r.armed && r.e <= sw.reset) {
    r.armed = true;
    events.push("reset");
  }
  // The lamp: a damped pendulum, pulled at the anchor by the cord.
  const Q = T0 * (t0x * dAx + t0y * dAy);
  r.omega += ((-DOME.mass * RIG.g * r.L * Math.sin(r.theta) - r.cTheta * r.omega + Q) / r.I) * h;
  r.theta += r.omega * h;
}

/** Advances the rig `dt` seconds (clamped to 1/30 s). Returns the switch events in order: "click" when the latch trips, "reset" when it re-arms. */
export function stepRig(r: Rig, dt: number, hand: Hand | null = null): ("click" | "reset")[] {
  const events: ("click" | "reset")[] = [];
  let left = clamp(Number.isFinite(dt) ? dt : 0, 0, RIG.maxStep);
  while (left > 1e-9) {
    const h = Math.min(left, RIG.subStep);
    substep(r, h, hand, events);
    left -= h;
  }
  return events;
}

/** Still, to within `eps` m/s everywhere. */
export function rigSettled(r: Rig, eps = 0.002): boolean {
  for (let i = 1; i <= r.N; i++) if (Math.abs(r.vx[i]) > eps || Math.abs(r.vy[i]) > eps) return false;
  if (Math.abs(r.omega) * (r.Ls + 0.3) > eps) return false;
  return Math.abs(r.ev) <= eps;
}

/** Stop dead, once motion is below a fraction of a pixel a frame. */
export function freezeRig(r: Rig) {
  r.vx.fill(0);
  r.vy.fill(0);
  r.omega = 0;
  r.ev = 0;
}

/** The depth of a full programmed pull below the acorn's rest, past the stop. */
export const PULL_DEPTH = SWITCH.travel + 0.014;

export const FILAMENT = { room: 300, draper: 760, tau: 0.15, subStep: 1 / 600, maxStep: 1 / 30 };

/** Advances the filament temperature: C·dT/dt = P·on − k(T⁴ − T_room⁴), settling at `warm`. */
export function stepFilament(T: number, on: boolean, dt: number, warm = 2700, tau = FILAMENT.tau): number {
  const Tr = FILAMENT.room;
  const rate = warm / tau;
  const span = warm ** 4 - Tr ** 4;
  let t = clamp(Number.isFinite(T) ? T : Tr, Tr, warm);
  let left = clamp(dt, 0, FILAMENT.maxStep);
  while (left > 1e-9) {
    const h = Math.min(left, FILAMENT.subStep);
    t += rate * ((on ? 1 : 0) - (t ** 4 - Tr ** 4) / span) * h;
    left -= h;
  }
  return clamp(t, Tr, warm);
}

/** How brightly the filament glows, 0 to 1: nothing below the Draper point, full at the warm temperature. */
export const glowOf = (T: number, warm = 2700) => clamp((T - FILAMENT.draper) / (warm - FILAMENT.draper), 0, 1) ** 1.6;

/** Blackbody colour at T kelvin as "rgb(r g b)" (Tanner Helland's fit). */
export function blackbody(T: number): string {
  const t = T / 100;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return `rgb(${[r, g, b].map((v) => Math.round(clamp(v, 0, 255))).join(" ")})`;
}
