/* Where each card of the box stands, as plain numbers. No React. */
export const wrap = (value: number, size: number) => (size > 0 ? ((value % size) + size) % size : 0);

/* Adapted from clankclankclankclank/react-juice (MIT, Copyright (c) 2026 React Juice) src/components/juice/card-wheel.tsx at 61a0bf1. */

/**
 * The tabs are cut in steps, like dividers: card 0 has the first cut, card 1 the second, and after `cuts` it starts over.
 * The box counts in places, a whole number of rounds of cuts, so two tabs with the same cut are never closer than one round.
 */
export function placesFor(count: number, cuts: number): number {
  return count <= cuts ? count : Math.ceil(count / cuts) * cuts;
}

/** The nearest place on an endless wheel that shows card `to`, from `at`. */
export function nearest(at: number, to: number, places: number): number {
  const off = wrap(to - at, places);
  return at + (off > places / 2 ? off - places : off);
}

/** The share of a flip spent falling; the rest brings the card up at the back. */
const FALL = 0.62;

export interface Pose {
  transform: string;
  opacity: number;
  z: number;
  /** Places behind the front, 0 at the front. */
  deep: number;
  /** How much of its writing shows: a card behind the front one is blank paper. */
  ink: number;
}

/** Card `back` places behind the front one. Between the last place and the front it is falling forward over the bar. */
export function pose(back: number, places: number, rise: number): Pose {
  const fall = places > 1 && back > places - 1 ? places - back : 0;
  if (fall > 0 && fall < FALL)
    return { transform: `rotateX(${(-((fall / FALL) ** 1.25) * 82).toFixed(2)}deg)`, opacity: Math.min(1, (FALL - fall) / 0.26), z: 200, deep: 0, ink: 1 };
  const deep = fall ? places - 1 : back;
  const settle = fall ? Math.min(1, Math.max(0, (fall - 0.7) / 0.3)) : 1;
  return { transform: `translateY(${(-deep * rise * (0.7 + 0.3 * settle)).toFixed(2)}px)`, opacity: settle, z: 100 - Math.round((fall ? places : back) * 2), deep, ink: Math.max(0, 1 - deep * 1.4) };
}
