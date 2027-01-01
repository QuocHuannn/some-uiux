/** @registry part-of="gift-unwrap" */
/** The present as an object in space: how its faces, its bow and its ribbon look from where you stand. No React, no DOM. */

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];

/* Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors) packages/antics/src/components/gift-box-ribbon-pull/index.tsx at eaecc2e.
   Rewritten for some-uiux: the box, the lid and the bow are solid and lit instead of flat shapes on a canvas, either end of the
   ribbon can be pulled, a pull let go early goes back, and the present can be wrapped again. */

/** The drawing, in its own units: the middle of the box's floor is at 0, 0. */
export const VIEW = { left: 150, top: 190, width: 300, height: 246 } as const;

/** Width, height and depth of the box; `over` is how far the lid stands out, `rim` how far it comes down. */
export const BOX = { w: 168, h: 104, d: 148, over: 4, rim: 32, top: 109 } as const;
/** Width of the ribbon round the box. */
export const BAND = 22;

const YAW = (-27 * Math.PI) / 180;
const PITCH = (25 * Math.PI) / 180;
const [cy, sy, cp, sp] = [Math.cos(YAW), Math.sin(YAW), Math.cos(PITCH), Math.sin(PITCH)];
const LIGHT: V3 = norm([-0.5, 0.78, 0.55]);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const n1 = (v: number) => (Math.abs(v) < 0.05 ? "0" : v.toFixed(1));
const n4 = (v: number) => (Math.abs(v) < 5e-5 ? "0" : v.toFixed(4));
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function norm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** World (x right, y up, z to you) to the turned space the bow lives in: across the screen, up, to you. */
const turned = ([x, y, z]: V3): V3 => [x * cy + z * sy, y, -x * sy + z * cy];
const flat = ([x, y, z]: V3): V2 => [x, -y * cp + z * sp];
export const project = (p: V3): V2 => flat(turned(p));
/** Towards you, 1, or away, -1. */
const facing = (n: V3) => n[1] * sp + turned(n)[2] * cp;

export interface Face {
  /** SVG matrix from the face's own flat units. */
  matrix: string;
  /** Above 0 when it is turned to you. */
  seen: number;
  /** -1 in the shade to 1 in the light. */
  light: number;
}

/** A face with one corner at `o`, `u` across and `v` down (unit vectors). */
export function face(o: V3, u: V3, v: V3): Face {
  const [O, U, V] = [project(o), project(u), project(v)];
  const n = cross(v, u);
  return { matrix: `matrix(${n4(U[0])} ${n4(U[1])} ${n4(V[0])} ${n4(V[1])} ${O[0].toFixed(2)} ${O[1].toFixed(2)})`, seen: facing(n), light: dot(n, LIGHT) };
}

const { w, h, d, over, rim, top } = BOX;
const X: V3 = [1, 0, 0];
const Z: V3 = [0, 0, 1];
const DOWN: V3 = [0, -1, 0];
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];

/** The body: what you see from outside, and the inside of the two far walls. */
export const BODY = {
  front: face([-w / 2, h, d / 2], X, DOWN),
  side: face([w / 2, h, d / 2], neg(Z), DOWN),
  back: face([-w / 2, h, -d / 2], X, DOWN),
  left: face([-w / 2, h, d / 2], neg(Z), DOWN),
  floor: face([-w / 2, 0, -d / 2], X, Z),
} as const;
/** Corners of the opening: back left, back right, front right, front left. */
export const MOUTH = ([[-w / 2, h, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]] as const).map((p) => project(p));
export const KNOT = project([0, top + 1, 0]);

export interface LidPose {
  /** From where it sits on the box. */
  at: V3;
  /** Radians round x, then round z. */
  tip: number;
  roll: number;
}
export const LID_ON: LidPose = { at: [0, 0, 0], tip: 0, roll: 0 };
export const LID = { w: w + over * 2, d: d + over * 2, h: rim } as const;
export type LidFace = "top" | "front" | "side" | "back" | "left";
export const LID_FACES: readonly LidFace[] = ["back", "left", "front", "side", "top"];

export function lid(pose: LidPose): Record<LidFace, Face> {
  const [ct, st, cr, sr] = [Math.cos(pose.tip), Math.sin(pose.tip), Math.cos(pose.roll), Math.sin(pose.roll)];
  const turn = ([x, y, z]: V3): V3 => {
    const [a, b] = [y * ct - z * st, y * st + z * ct];
    return [x * cr - a * sr, x * sr + a * cr, b];
  };
  const mid: V3 = [pose.at[0], pose.at[1] + top - rim / 2, pose.at[2]];
  const [a, b, c] = [LID.w / 2, LID.h / 2, LID.d / 2];
  const at = (o: V3, u: V3, v: V3) => face(add(mid, turn(o)), turn(u), turn(v));
  return {
    top: at([-a, b, -c], X, Z),
    front: at([-a, b, c], X, DOWN),
    side: at([a, b, c], neg(Z), DOWN),
    back: at([a, b, -c], neg(X), DOWN),
    left: at([-a, b, -c], Z, DOWN),
  };
}

/* ── Ribbon ── */

/** One short piece of ribbon: its outline, and how light it is, 0 (deep shade) to LEVELS - 1. */
export interface Quad {
  d: string;
  level: number;
}
export const LEVELS = 41;
/** The colour of each level, from the one ribbon colour. */
export const TONES = Array.from({ length: LEVELS }, (_, i) => {
  const s = (i / (LEVELS - 1)) * 2 - 1;
  return s < 0 ? `color-mix(in oklab, var(--su-gift-ribbon), black ${Math.round(-s * 62)}%)` : `color-mix(in oklab, var(--su-gift-ribbon), white ${Math.round(s * 62)}%)`;
});
const level = (s: number) => Math.round(clamp((s + 1) / 2) * (LEVELS - 1));

/** Satin: soft in the shade, with a narrow sheen where it turns through the light. */
function satin(n: V3, back: boolean) {
  const view: V3 = [0, sp, cp];
  const half = norm(add(turned(LIGHT), view));
  const diffuse = dot(n, turned(LIGHT));
  const shine = Math.max(0, dot(n, half)) ** 14;
  return back ? -0.5 + 0.32 * Math.max(0, diffuse) : -0.12 + 0.4 * Math.max(0, diffuse) + 0.42 * shine;
}

const bez = (p: readonly [V3, V3, V3, V3], t: number): V3 => {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
  return [0, 1, 2].map((i) => k[0] * p[0][i]! + k[1] * p[1][i]! + k[2] * p[2][i]! + k[3] * p[3][i]!) as unknown as V3;
};
const quad = (a: V2, b: V2, c: V2, e: V2) => `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}L${n1(c[0])} ${n1(c[1])}L${n1(e[0])} ${n1(e[1])}Z`;

/** Pieces of one loop. */
export const LOOP = 28;
const OVER: readonly [V3, V3, V3, V3] = [[1, 6, -2], [20, 44, -18], [60, 68, -24], [80, 44, -4]];
const UNDER: readonly [V3, V3, V3, V3] = [[80, 44, -4], [93, 28, 10], [56, 2, 26], [1, 2, 7]];

/** A loop of the bow, `k` of its full size, nodding by `nod`. Far pieces first. */
export function loop(side: -1 | 1, k: number, nod = 0): Quad[] {
  if (k < 0.05) return [];
  const [c, s] = [Math.cos(nod), Math.sin(nod)];
  const line = Array.from({ length: LOOP + 1 }, (_, i): V3 => {
    const t = i / LOOP;
    const p = t < 0.5 ? bez(OVER, t * 2) : bez(UNDER, t * 2 - 1);
    const [x, y] = [p[0] * k, p[1] * k];
    return [x * c + y * s, -x * s + y * c, p[2] * k];
  });
  const edge = line.map((p, i) => {
    const along = norm(add(line[Math.min(LOOP, i + 1)]!, line[Math.max(0, i - 1)]!, -1));
    const t = i / LOOP;
    // Gathered in the knot, full at the bend. The far half leans back, so you look into the loop.
    const lean: V3 = [0.1, mix(0.62, 0.8, t), 0.6];
    const across = norm(add(lean, along, -dot(lean, along)));
    const half = (mix(10, 34, Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) ** 0.7) / 2) * mix(0.4, 1, clamp(k * 1.3));
    return { p, along, across, a: add(p, across, half), b: add(p, across, -half) };
  });
  const flip = (v: V3): V3 => (side < 0 ? [-v[0], v[1], v[2]] : v);
  const out: (Quad & { depth: number })[] = [];
  for (let i = 0; i < LOOP; i++) {
    const [e, f] = [edge[i]!, edge[i + 1]!];
    // The outside of a loop looks away from its middle.
    const outside = flip(norm(cross(e.across, e.along)));
    const shown = outside[1] * sp + outside[2] * cp;
    const nrm = shown >= 0 ? outside : neg(outside);
    const t = (i + 0.5) / LOOP;
    const pinch = Math.min(1, Math.min(t, 1 - t) * 6);
    const light = satin(nrm, shown < 0) - 0.28 * (1 - pinch);
    out.push({ d: quad(flat(flip(e.a)), flat(flip(f.a)), flat(flip(f.b)), flat(flip(e.b))), level: level(light), depth: (e.p[2] + f.p[2]) * cp + (e.p[1] + f.p[1]) * sp });
  }
  return out.sort((a, b) => a.depth - b.depth);
}

/* ── The two ends, and the ribbon once it is loose ── */

/** Points of one end, the knot included. */
export const LINKS = 20;
export const END_LENGTH = [84, 128] as const;
export const RIBBON = 21;

/** How each end lies over the lid and down the front, from the knot. */
const LIE: readonly (readonly V2[])[] = [
  [[0, 0], [-16, 9], [-38, 15], [-56, 17], [-66, 26], [-69, 42], [-76, 56], [-88, 62]],
  [[0, 0], [7, 14], [15, 29], [20, 40], [22, 58], [17, 76], [18, 92], [29, 104], [46, 106]],
];

/** Even steps along a line; `length` cuts or stretches it. */
export function even(p: readonly V2[], count: number, length?: number): [number, number][] {
  const at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  const total = at.at(-1)!;
  const k = length ? length / total : 1;
  let j = 1;
  return Array.from({ length: count }, (_, i) => {
    const want = (total * i) / (count - 1);
    while (j < p.length - 1 && at[j]! < want) j++;
    const t = clamp((want - at[j - 1]!) / (at[j]! - at[j - 1]! || 1));
    return [mix(p[j - 1]![0], p[j]![0], t) * k, mix(p[j - 1]![1], p[j]![1], t) * k];
  });
}

/** A smooth line through the points. */
function smooth(p: readonly V2[], per = 8): V2[] {
  const out: V2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(p.length - 1, i + 2)]!];
    for (let k = i ? 1 : 0; k <= per; k++) {
      const t = k / per;
      const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}
export const REST = LIE.map((p, i) => even(smooth(p), LINKS, END_LENGTH[i]).map(([x, y]): V2 => [x + KNOT[0], y + KNOT[1]]));

export interface Strip {
  quads: Quad[];
  /** Its outline, for the shadow under it. */
  outline: string;
}

/**
 * A strip of ribbon along `p`, lit by the way it runs. `turn(i)` says how it is turned at a point: 1 shows its front, -1 its
 * back. `cut` gives the first, the last or both ends a swallow tail; `gather` narrows the first points into a knot.
 */
export function strip(p: readonly V2[], { turn, cut, gather = false, flip = 1 }: { turn?: (i: number) => number; cut: readonly [boolean, boolean]; gather?: boolean; flip?: 1 | -1 }): Strip {
  const last = p.length - 1;
  const one: V2[] = [];
  const two: V2[] = [];
  for (let i = 0; i <= last; i++) {
    const [a, b] = [p[Math.max(0, i - 1)]!, p[Math.min(last, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const half = ((turn ? Math.max(0.16, Math.abs(turn(i)) ** 0.7) : 1) * (gather ? mix(0.42, 1, clamp(i / 4)) : 1) * RIBBON) / 2;
    one.push([p[i]![0] + nx * half, p[i]![1] + ny * half]);
    two.push([p[i]![0] - nx * half, p[i]![1] - ny * half]);
  }
  const quads: Quad[] = [];
  for (let i = 0; i < last; i++) {
    const [a, b] = [p[i]!, p[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const way = ((b[0] - a[0]) / l) * flip;
    const face = turn ? turn(i + 0.5) : 1;
    const light = face < 0 ? -0.5 + 0.16 * way : 0.02 + 0.34 * way + 0.12 * (1 - Math.abs(way)) * ((b[1] - a[1]) / l < 0 ? 1 : 0);
    const poly = i === last - 1 && cut[1] ? [one[i]!, one[i + 1]!, a, two[i + 1]!, two[i]!] : i === 0 && cut[0] ? [one[1]!, one[0]!, b, two[0]!, two[1]!] : [one[i]!, one[i + 1]!, two[i + 1]!, two[i]!];
    quads.push({ d: `M${poly.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z`, level: level(light) });
  }
  const notch = [...(cut[1] ? [p[last - 1]!] : []), ...[...two].reverse(), ...(cut[0] ? [p[1]!] : [])];
  return { quads, outline: `M${[...one, ...notch].map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z` };
}

/* ── Tissue paper ── */

export interface Fold {
  d: string;
  /** Share of black over it. */
  shade: number;
}
/** One crumpled sheet standing along an edge of the opening: its rim goes up and down, its creases run to the box. */
function sheet(line: readonly V2[], rise: readonly number[], deep: number): Fold[] {
  const n = rise.length;
  // Held in by the walls.
  const foot = even(line, n).map(([x, y], i): V2 => [(x + (i % 2 ? 4 : -3)) * 0.93, y + deep]);
  const rim = even(line, n).map(([x, y], i): V2 => [x + ((i * 7) % 5) - 2, y - rise[i]!]);
  const poly = (...q: V2[]) => `M${q.map((v) => `${n1(v[0])} ${n1(v[1])}`).join("L")}Z`;
  const out: Fold[] = [];
  for (let i = 0; i < n - 1; i++) {
    const up = rise[i + 1]! > rise[i]!;
    out.push({ d: poly(rim[i]!, rim[i + 1]!, up ? foot[i]! : foot[i + 1]!), shade: up ? 0.13 : 0.02 }, { d: up ? poly(rim[i + 1]!, foot[i + 1]!, foot[i]!) : poly(rim[i]!, foot[i + 1]!, foot[i]!), shade: up ? 0.07 + (i % 3) * 0.03 : 0.05 + (i % 2) * 0.05 });
  }
  return out;
}
export const TISSUE = {
  back: [...sheet([MOUTH[3]!, MOUTH[0]!], [6, 17, 10, 22, 14, 26], 22), ...sheet([MOUTH[0]!, MOUTH[1]!], [24, 13, 27, 19, 30, 12, 20, 9, 16, 4], 24)],
  front: [...sheet([MOUTH[1]!, MOUTH[2]!], [5, 14, 7, 17, 8, 12], 16), ...sheet([MOUTH[3]!, MOUTH[2]!], [7, 15, 6, 18, 11, 20, 8, 15, 12], 16)],
} as const;
