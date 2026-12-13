/** Pure parts of Photo Finish: places, the dead-heat rule and the photo-finish test. No React. */

export interface Racer {
  id: string;
  name: string;
  /** The line under the name: "Hosted · large". */
  detail?: string;
  /** How much of the answer is written, 0 to 1. */
  progress: number;
  /** Set once done: how long it took, in ms. */
  finishedMs?: number;
  /** Tokens written so far, for the line under the lane. */
  tokens?: number;
}

export interface Placing {
  racer: Racer;
  /** 1-based; shared on a dead heat. Undefined while still racing. */
  place?: number;
  /** ms behind the winner (finishers only). */
  behindMs?: number;
}

/** Finishers by time first (a shared place on a dead heat), the rest by progress. */
export function placings(racers: Racer[]): Placing[] {
  const done = racers.filter((r) => r.finishedMs !== undefined).sort((a, b) => a.finishedMs! - b.finishedMs!);
  const out: Placing[] = [];
  let place = 0;
  done.forEach((r, i) => {
    if (i === 0 || r.finishedMs !== done[i - 1]!.finishedMs) place = i + 1;
    out.push({ racer: r, place, behindMs: r.finishedMs! - done[0]!.finishedMs! });
  });
  const rest = racers.filter((r) => r.finishedMs === undefined).sort((a, b) => b.progress - a.progress);
  return [...out, ...rest.map((racer): Placing => ({ racer }))];
}

/** True when the first two to finish came in within `photoMs` of each other (and not a dead heat at 0 with one racer). */
export function isPhotoFinish(racers: Racer[], photoMs = 150): boolean {
  const done = racers.filter((r) => r.finishedMs !== undefined).sort((a, b) => a.finishedMs! - b.finishedMs!);
  return done.length >= 2 && done[1]!.finishedMs! - done[0]!.finishedMs! <= photoMs;
}

/** The first finisher, or undefined while nobody is done. */
export function winnerOf(racers: Racer[]): Racer | undefined {
  return placings(racers).find((p) => p.place === 1)?.racer;
}

const ORD = ["th", "st", "nd", "rd"];
export const ordinal = (n: number) => `${n}${ORD[n % 100 >= 11 && n % 100 <= 13 ? 0 : (n % 10 < 4 ? n % 10 : 0)]}`;
export const seconds = (ms: number) => `${(ms / 1000).toFixed(2)}s`;
