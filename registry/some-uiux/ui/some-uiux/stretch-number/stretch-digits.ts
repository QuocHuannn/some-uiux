// The ten digits as one line each, at any width: only the straight parts get longer, the curves and the pen stay. All have
// the same number of points, so each can bend into each. No React, no DOM.

/** Height a digit is drawn for, the weight of a bar and of a stem, and the gap between two digits. */
export const DIGIT = { tall: 168, bar: 30, stem: 45, gap: 10 } as const;
/** Points on the line of a digit. */
export const POINTS = 180;

type Corner = [x: number, y: number, rx?: number, ry?: number];
// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/stretch-number.tsx at f353814.
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The corners of a digit in a box of `w` by `h`. `o` and `p` are half a bar and half a stem: a flat end reaches as far as a curve. */
function corners(n: number, w: number, h: number, o: number, p: number): Corner[] {
  const m = h * 0.47;
  const r = Math.min(w / 2, h * 0.46);
  // A narrow digit gets straight sides, a wide one round ones.
  const side = Math.min(h / 2, w * 0.85);
  const up = m / 2;
  const down = (h - m) / 2;
  // The upper half is a little narrower, or the digit looks as if it falls over.
  const e = Math.min(w * 0.03, 6);
  switch (n) {
    case 0:
      return [[w / 2, 0], [w, 0, r, side], [w, h, r, side], [0, h, r, side], [0, 0, r, side], [w / 2, 0]];
    case 1:
      return [[-p, h * 0.23], [w, h * 0.23, Math.min(w * 0.7, h * 0.3), h * 0.2], [w, -o], [w, h + o]];
    case 2:
      return [[0, h * 0.29], [0, 0, r, h * 0.25], [w, 0, r, up], [w, m, r, up], [0, m, r, down * 1.1], [0, h], [w + p, h]];
    case 3:
      return [[e, h * 0.27], [e, 0, r, h * 0.23], [w - e, 0, r, up], [w - e, m, r, up], [w * 0.34, m], [w, m, r, down], [w, h, r, down], [0, h, r, h * 0.24], [0, h * 0.72]];
    case 4: {
      const q = h * 0.73;
      const s = w * 0.76;
      return [[w + p, q], [0, q], [0, q - h * 0.1], [s - Math.min(w * 0.2, h * 0.16), 0], [s, 0], [s, h + o]];
    }
    case 5:
      return [[w + p - e, 0], [e, 0], [e, h * 0.43], [w, h * 0.43, r, h * 0.285], [w, h, r, h * 0.285], [0, h, r, h * 0.23], [0, h * 0.73]];
    case 6:
      return [[w - e, h * 0.27], [w - e, 0, r, h * 0.23], [0, 0, r, side], [0, h, r, side], [w, h, r, h * 0.29], [w, h * 0.42, r, h * 0.29], [p * 0.08, h * 0.42, r, h * 0.17], [p * 0.08, h * 0.62]];
    case 7:
      return [[-p, 0], [w, 0], [w, h * 0.13], [w * 0.36, h * 0.66, h * 0.3, h * 0.26], [w * 0.36, h + o]];
    case 8:
      return [[w / 2, m], [e, m, r, up], [e, 0, r, up], [w - e, 0, r, up], [w - e, m, r, up], [w / 2, m], [0, m, r, down], [0, h, r, down], [w, h, r, down], [w, m, r, down], [w / 2, m]];
    default:
      return corners(6, w, h, o, p).map(([x, y, a, b]): Corner => [w - x, h - y, a, b]);
  }
}

/** Which point sits on which sharp corner, for each digit: it stays there while the digit gets wider. */
const pinned: Record<number, number[]> = {};

/** The line of digit `n`, `w` wide and `h` high, as x and y from 0 to 1. */
export function digitLine(n: number, w: number, h: number, o: number, p: number): Float32Array {
  const raw = corners(n, w, h, o, p);
  const path: [number, number][] = [];
  const sharp: number[] = [];
  raw.forEach(([x, y, rx, ry], i) => {
    const a = raw[i - 1];
    const b = raw[i + 1];
    if (!rx || !ry || !a || !b) {
      if (a && b) sharp.push(path.length);
      path.push([x, y]);
      return;
    }
    /** Where the curve begins, on the way to the corner `to`. */
    const cut = (to: Corner): [number, number] => {
      const dx = to[0] - x;
      const dy = to[1] - y;
      const long = Math.hypot(dx, dy) || 1;
      const r = Math.min((Math.abs(dx) * rx + Math.abs(dy) * ry) / long, long * (to[2] ? 0.5 : 1));
      return [x + (dx / long) * r, y + (dy / long) * r];
    };
    const [ax, ay] = cut(a);
    const [bx, by] = cut(b);
    // A little fuller than an ellipse.
    const k = 0.62;
    const c1 = [mix(ax, x, k), mix(ay, y, k)] as const;
    const c2 = [mix(bx, x, k), mix(by, y, k)] as const;
    for (let j = 0; j <= 16; j++) {
      const t = j / 16;
      const u = 1 - t;
      path.push([u ** 3 * ax + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * bx, u ** 3 * ay + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * by]);
    }
  });
  const far = [0];
  for (let i = 1; i < path.length; i++) far.push(far[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]));
  const marks = [0, ...sharp, path.length - 1];
  const all = far[path.length - 1]!;
  const fixed = (pinned[n] ??= marks.map((k) => Math.round((far[k]! / all) * (POINTS - 1))));
  const out = new Float32Array(POINTS * 2);
  for (let i = 0, k = 0, j = 0; i < POINTS; i++) {
    while (j < fixed.length - 2 && i >= fixed[j + 1]!) j++;
    const part = (i - fixed[j]!) / (fixed[j + 1]! - fixed[j]! || 1);
    const want = mix(far[marks[j]!]!, far[marks[j + 1]!]!, part);
    while (k < far.length - 2 && far[k + 1]! < want) k++;
    const t = clamp01((want - far[k]!) / (far[k + 1]! - far[k]! || 1));
    out[i * 2] = mix(path[k]![0], path[k + 1]![0], t) / w;
    out[i * 2 + 1] = mix(path[k]![1], path[k + 1]![1], t) / h;
  }
  return out;
}

/** A line can be drawn from either end, and 0 and 8 can start anywhere. */
export interface Way {
  back: boolean;
  from: number;
}
export const isLoop = (n: number) => n === 0 || n === 8;
export function pointAt(k: number, n: number, { back, from }: Way): number {
  if (isLoop(n)) return (from + (back ? -k : k) + (POINTS - 1) * 2) % (POINTS - 1);
  return back ? POINTS - 1 - k : k;
}
/** The way to draw `goal` that is nearest to `shape`, so a digit bends into the next one and never turns inside out. */
export function nearestWay(shape: Float32Array, goal: Float32Array, n: number): Way {
  let best: Way = { back: false, from: 0 };
  let least = Infinity;
  for (const back of [false, true])
    for (let from = 0; from < (isLoop(n) ? POINTS - 1 : 1); from += 6) {
      let sum = 0;
      for (let k = 0; k < POINTS; k += 6) {
        const g = pointAt(k, n, { back, from });
        sum += (shape[k * 2]! - goal[g * 2]!) ** 2 + (shape[k * 2 + 1]! - goal[g * 2 + 1]!) ** 2;
      }
      if (sum < least) {
        best = { back, from };
        least = sum;
      }
    }
  return best;
}
/** Where a line starts and how far it reaches, along x (0) or y (1). */
export function reach(list: Float32Array, axis: 0 | 1): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (let i = axis; i < list.length; i += 2) {
    low = Math.min(low, list[i]!);
    high = Math.max(high, list[i]!);
  }
  return [low, high - low || 1];
}
