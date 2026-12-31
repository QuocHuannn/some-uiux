/** @registry part-of="drafting-ruler" */
/** Where a ruler lies and what is drawn along it, in units of the drawing. No React, no DOM. */

export interface RulerPoint {
  x: number;
  y: number;
}

/** A drawn line, in units from the top left corner of the drawing. */
export interface RulerLine {
  id: string;
  from: RulerPoint;
  to: RulerPoint;
}

/** Where the 0 of the upper edge lies, in units, and the turn about it in degrees, clockwise. */
export interface RulerPose extends RulerPoint {
  angle: number;
}

export type RulerEdge = "upper" | "lower";

/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/drafting-ruler/ruler-geometry.ts and references/drafting-ruler/use-ruler.ts at 00caacd.
   Rewritten for some-uiux: only the way a ruler is laid, turned and drawn along; the drawing, the units, the words and the state are our own. */

const rad = (deg: number) => (deg * Math.PI) / 180;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Rounds away what floating point adds: 0.30000000000000004. */
export const tidy = (v: number) => Math.round(v * 1e6) / 1e6;

export const lineLength = (l: Pick<RulerLine, "from" | "to">) => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y);
export const lineAngle = (l: Pick<RulerLine, "from" | "to">) => (Math.atan2(l.to.y - l.from.y, l.to.x - l.from.x) * 180) / Math.PI;

/** -180 (left out) to 180. */
export const turn180 = (deg: number) => {
  const v = ((((deg + 180) % 360) + 360) % 360) - 180;
  return v === -180 ? 180 : v;
};
/** The same line, never upside down. */
export const readable = (deg: number) => (deg > 90 ? deg - 180 : deg <= -90 ? deg + 180 : deg);

/** A place on the ruler, `along` from 0 and `across` from the upper edge, on the drawing. */
export function onDrawing(pose: RulerPose, along: number, across: number): RulerPoint {
  const [c, s] = [Math.cos(rad(pose.angle)), Math.sin(rad(pose.angle))];
  return { x: pose.x + along * c - across * s, y: pose.y + along * s + across * c };
}

/** The other way round: a place on the drawing, seen from the ruler. */
export function onRuler(pose: RulerPose, p: RulerPoint): { along: number; across: number } {
  const [c, s] = [Math.cos(rad(pose.angle)), Math.sin(rad(pose.angle))];
  const [x, y] = [p.x - pose.x, p.y - pose.y];
  return { along: x * c + y * s, across: -x * s + y * c };
}

/** The part of a ruler's edge that lies on the drawing, along the ruler; null when none of it does. */
export function reach(pose: RulerPose, across: number, length: number, width: number, height: number): readonly [number, number] | null {
  const p = onDrawing(pose, 0, across);
  let [low, high] = [0, length];
  for (const [at, go, end] of [[p.x, Math.cos(rad(pose.angle)), width], [p.y, Math.sin(rad(pose.angle)), height]] as const) {
    if (Math.abs(go) < 1e-9) {
      if (at < 0 || at > end) return null;
      continue;
    }
    const [a, b] = [-at / go, (end - at) / go];
    low = Math.max(low, Math.min(a, b));
    high = Math.min(high, Math.max(a, b));
  }
  return high > low ? [low, high] : null;
}

/** The nearest mark between two places, both included. */
export const snap = (v: number, step: number, [low, high]: readonly [number, number]) => tidy(clamp(Math.round(v / step), Math.ceil(low / step - 1e-6), Math.floor(high / step + 1e-6)) * step);

/** The next of 1, 2, 5, 10, 20, 50 and so on. */
export function round125(v: number): number {
  if (v <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(v) + 1e-9);
  return p * [1, 2, 5, 10].find((m) => m * p >= v - 1e-9)!;
}

/** Keeps the middle of the ruler on the drawing, so there is always something to take hold of. */
export function keepOn(pose: RulerPose, length: number, thick: number, width: number, height: number): RulerPose {
  const mid = onDrawing(pose, length / 2, thick / 2);
  return { x: pose.x + clamp(mid.x, 0, width) - mid.x, y: pose.y + clamp(mid.y, 0, height) - mid.y, angle: pose.angle };
}

const DETENT = 15;
/** Turns stick a little at every 15 degrees, and move by tenths in between. */
export function detent(deg: number): number {
  const v = turn180(deg);
  const near = Math.round(v / DETENT) * DETENT;
  return turn180(Math.abs(v - near) < 1.5 ? near : Math.round(v * 10) / 10);
}
