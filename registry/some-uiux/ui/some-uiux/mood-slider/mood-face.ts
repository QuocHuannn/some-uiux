/* The face, from -1 (low) through 0 to 1 (high). Every part is a path of the same shape, so any mood in between can be drawn. */

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const f = (n: number) => Math.round(n * 100) / 100;

export interface Face {
  mouth: string;
  /** The two corners you pull. */
  corners: [number, number, number, number];
  eyes: string;
  eyeWidth: number;
  brows: string;
  browOpacity: number;
  /** Degrees and px: the head leans and lifts a little with the mood. */
  tilt: number;
  lift: number;
}

/* The drawing is adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/mouth-slide.tsx at 6b1967e. */
/** In a box of 164 by 164 with the middle at 0, 0. */
export function faceAt(mood: number): Face {
  const m = clamp(mood, -1, 1);
  const side = 31 + Math.abs(m) * 6;
  const corner = 29 - m * 13;
  // Level in the middle: a face that smiles already would answer for someone.
  const dip = 24 + m * (m < 0 ? 21 : 29) + corner * 0.18;
  // High up the scale the smile opens.
  const open = clamp((m - 0.45) / 0.55);
  // The eyes are dots that close into arcs when it is a good day.
  const arc = clamp((m - 0.5) / 0.5);
  const low = clamp((-m - 0.3) / 0.7);
  const wide = 0.15 + 7 * arc;
  const y = -16 + 3 * arc + low * 2;
  const sad = clamp(-m) * 5;
  return {
    mouth: `M${f(-side)} ${f(corner)}Q0 ${f(dip)} ${f(side)} ${f(corner)}Q0 ${f(dip - open * 27)} ${f(-side)} ${f(corner)}Z`,
    corners: [f(-side), f(corner), f(side), f(corner)],
    eyes: [-24, 24].map((x) => `M${f(x - wide)} ${f(y)}Q${x} ${f(y - 13 * arc)} ${f(x + wide)} ${f(y)}`).join(""),
    eyeWidth: f(12.5 - 6 * arc),
    brows: `M-36 ${f(-31 + sad)}L-16 ${f(-34 - sad)}M36 ${f(-31 + sad)}L16 ${f(-34 - sad)}`,
    browOpacity: f(clamp((-m - 0.15) / 0.5)),
    tilt: f(m * 6),
    lift: f(m < 0 ? -m * 5 : -m * 4),
  };
}

/** Where step `index` of `count` sits between -1 and 1, and the nearest step to a place in between. */
export const moodOf = (index: number, count: number) => (count < 2 ? 0 : (index / (count - 1)) * 2 - 1);
export const stepAt = (mood: number, count: number) => Math.round(((clamp(mood, -1, 1) + 1) / 2) * (count - 1));
