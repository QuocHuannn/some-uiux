/* The line and what hangs on it, as plain numbers. No React. */
/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/clothesline.tsx at 61a0bf1. */

/** Something hanging by one peg: its lean in radians and how fast that changes. */
export interface Hung {
  angle: number;
  turn: number;
}

/** The most a photo leans, in radians. */
export const MAX_LEAN = 0.32;

/**
 * Moves one photo on by `dt` seconds. `jerk` is how hard the line speeds up or slows down (px/s²): the photo lags behind
 * it like a pendulum. `air` is a light push while the line runs. Longer photos swing slower.
 */
export function swing(h: Hung, dt: number, jerk: number, air: number, length: number): void {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const d = dt / steps;
  const pull = 52 * Math.sqrt(220 / Math.max(120, length));
  for (let i = 0; i < steps; i++) {
    h.turn += (-Math.sin(h.angle) * pull - h.turn * 1.7 + jerk * 0.009 + air) * d;
    h.angle = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, h.angle + h.turn * d));
  }
}

export const isStill = (h: Hung) => Math.abs(h.angle) < 0.002 && Math.abs(h.turn) < 0.01;

/** How far the line hangs down at `x` of `width`, `sag` in the middle. */
export function sagAt(x: number, width: number, sag: number): number {
  const u = width > 0 ? Math.min(1, Math.max(0, x / width)) : 0;
  return sag * 4 * u * (1 - u);
}

/** `value` brought into [-before, lap - before). */
export function wrapAt(value: number, lap: number, before: number): number {
  return lap > 0 ? ((((value + before) % lap) + lap) % lap) - before : value;
}

/** How many times the row is hung so that a line of `width` never shows a hole. */
export function copiesFor(width: number, lap: number, widest: number): number {
  return lap > 0 ? Math.min(12, Math.ceil((width + widest) / lap) + 1) : 1;
}
