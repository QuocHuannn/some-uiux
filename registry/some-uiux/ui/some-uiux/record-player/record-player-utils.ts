/* Where the needle is, as plain numbers. No React. */
export interface RecordTrack {
  title: string;
  /** Seconds from the start of the side. */
  start: number;
}

/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/needle-drop.tsx at 61a0bf1. */

/** The deck is drawn on a 240 by 208 grid: the middle of the record, and the point the arm turns about. */
export const DECK = { w: 240, h: 208 } as const;
export const CENTER = { x: 100, y: 104 } as const;
export const PIVOT = { x: 212, y: 38 } as const;
/** From the pivot to the needle. */
export const ARM = 124;
/** Radius of the record, of its first groove, of its last one, and of the label. */
export const DISC = 90;
export const OUTER = 83;
export const INNER = 41;
export const LABEL = 32;

const APART = Math.hypot(PIVOT.x - CENTER.x, PIVOT.y - CENTER.y);
const deg = (rad: number) => (rad * 180) / Math.PI;
/** Direction from the pivot to the middle of the record. */
const TOWARD = deg(Math.atan2(CENTER.y - PIVOT.y, CENTER.x - PIVOT.x));

/** Degrees between the arm and the middle of the record with the needle `radius` from the middle. */
export const swingOf = (radius: number) => deg(Math.acos((ARM ** 2 + APART ** 2 - radius ** 2) / (2 * ARM * APART)));
/** The other way round: how far from the middle the needle is. */
export const radiusOf = (swing: number) => Math.sqrt(ARM ** 2 + APART ** 2 - 2 * ARM * APART * Math.cos((swing * Math.PI) / 180));

/** Where the arm rests, clear of the record. */
export const REST = swingOf(DISC + 15);
export const FURTHEST_IN = swingOf(INNER);

/** The arm is drawn pointing straight down; this turns it to a swing. */
export const armTurn = (swing: number) => Math.round((TOWARD - 90 - swing) * 1e4) / 1e4;
/** The swing that points the arm at a spot of the deck, kept between the last groove and the rest. */
export function swingTo(x: number, y: number): number {
  const angle = deg(Math.atan2(y - PIVOT.y, x - PIVOT.x));
  // atan2 jumps at 180 degrees, left of the pivot: bring it to the same side as the record.
  const near = ((((angle - TOWARD + 180) % 360) + 360) % 360) - 180;
  return Math.min(REST + 3, Math.max(FURTHEST_IN, -near));
}

/** Radius of the groove that plays at `share` (0 to 1) of the side. */
export const grooveAt = (share: number) => OUTER + (INNER - OUTER) * Math.min(1, Math.max(0, share));
/** The share a radius plays at, or null when the needle is beside the record. */
export function shareAt(radius: number): number | null {
  if (radius > DISC + 4) return null;
  return Math.min(1, Math.max(0, (OUTER - radius) / (OUTER - INNER)));
}

/** Index of the track that plays at `t`, 0 before the first. */
export function trackAt(tracks: readonly RecordTrack[], t: number): number {
  let at = 0;
  tracks.forEach((k, i) => {
    if (k.start <= t + 0.02) at = i;
  });
  return at;
}
