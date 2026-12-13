/** @registry part-of="easing-curves" */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#easing.html @3fe7293.

import { EASE } from "@/lib/some-uiux/motion-utils";

/** The four numbers of cubic-bezier(x1, y1, x2, y2). */
export type Bezier = [number, number, number, number];

export interface EasingPreset {
  id: string;
  label: string;
  value: Bezier;
  /** Presets with the same group share a labelled row. */
  group?: string;
}

/** y may leave 0..1 (an overshoot or a wind-up); x may not, CSS rejects it. */
export const Y_MIN = -0.6;
export const Y_MAX = 1.6;

/** The numbers inside a cubic-bezier() string. */
export function parseBezier(css: string): Bezier | null {
  const m = /cubic-bezier\(\s*([^)]+)\)/.exec(css);
  const n = m?.[1]?.split(",").map((s) => Number(s.trim()));
  return n && n.length === 4 && n.every(Number.isFinite) ? (n as Bezier) : null;
}

export const EASING_PRESETS: EasingPreset[] = [
  { id: "linear", label: "linear", value: [0, 0, 1, 1], group: "CSS" },
  { id: "ease", label: "ease", value: [0.25, 0.1, 0.25, 1], group: "CSS" },
  { id: "ease-in", label: "ease-in", value: [0.42, 0, 1, 1], group: "CSS" },
  { id: "ease-out", label: "ease-out", value: [0, 0, 0.58, 1], group: "CSS" },
  { id: "ease-in-out", label: "ease-in-out", value: [0.42, 0, 0.58, 1], group: "CSS" },
  { id: "kit-out", label: "Open and close", value: parseBezier(EASE.out)!, group: "Kit" },
  { id: "kit-in-out", label: "Move", value: parseBezier(EASE.inOut)!, group: "Kit" },
  { id: "kit-spring", label: "Confirm", value: parseBezier(EASE.spring)!, group: "Kit" },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Held to what CSS accepts and to the editor's range, on a 0.01 grid. */
export function clampBezier([x1, y1, x2, y2]: Bezier): Bezier {
  const x = (v: number) => round2(Math.min(1, Math.max(0, v)));
  const y = (v: number) => round2(Math.min(Y_MAX, Math.max(Y_MIN, v)));
  return [x(x1), y(y1), x(x2), y(y2)];
}

export const sameBezier = (a: Bezier, b: Bezier) => a.every((v, i) => Math.abs(v - b[i]!) < 0.005);

/** `cubic-bezier(0.22, 1, 0.36, 1)`, or `linear` for the straight line. */
export function bezierCss(b: Bezier): string {
  if (sameBezier(b, [0, 0, 1, 1])) return "linear";
  return `cubic-bezier(${b.map((v) => String(round2(v))).join(", ")})`;
}

/** Lowest and highest progress the curve reaches, at least 0 and 1: [-0.1, 1.1] for an easing that winds up and overshoots. */
export function bezierRange([, y1, , y2]: Bezier): [number, number] {
  let lo = 0;
  let hi = 1;
  for (let i = 1; i < 64; i++) {
    const t = i / 64;
    const u = 1 - t;
    const y = 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  return [lo, hi];
}

/** A small SVG path of the curve in a `size` square (y up, with room for an overshoot), for preset icons. */
export function bezierIcon([x1, y1, x2, y2]: Bezier, size = 16): string {
  const pad = size * 0.15;
  const s = size - pad * 2;
  const X = (x: number) => (pad + x * s).toFixed(1);
  // 0..1 spans 60% of the height so a curve up to 1.3 or down to -0.3 still fits.
  const Y = (y: number) => (size - pad - s * 0.2 - y * s * 0.6).toFixed(1);
  return `M${X(0)} ${Y(0)}C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}`;
}
