/** The offset that rounds off the two corners of position: sticky, as a function of scroll. No DOM. */

export interface StickyRange {
  /** Scroll the element stays stuck for, in px. */
  travel: number;
  /** Scroll one stop takes, in px. */
  span: number;
  /** Scroll there is before the element sticks, and after it is let go. A curve cannot start above the page or end below it. */
  lead?: number;
  tail?: number;
}

export interface StickyCurve {
  /** Scroll past the sticking point where the first offset starts and the last one ends. */
  from: number;
  to: number;
  /** Where the arrival ends, where the release starts, and where sticky lets go. */
  settled: number;
  leaving: number;
  travel: number;
  /** False when there is no room for a curve at all. */
  rounds: boolean;
  /** The offset at `x` px of scroll past the sticking point. Positive holds the element back, negative lets it leave early. */
  at(x: number): number;
}

/** An ease-out that leaves at three times the speed it averages: 1 - (1 - t)^3. */
const ease = (t: number) => 1 - (1 - t) ** 3;
const SPEED = 3;
/* Adapted from jesperlandberg/alpacka (MIT, Copyright (c) 2026 Jesper Landberg) packages/sticky/src/index.ts at 26801e9. */

/**
 * An ease-out that starts at scroll speed covers a third of the scroll it lasts. So the element starts to slow a third
 * of `span` before its line and has settled two thirds after it, and at both ends of that stretch the offset is zero
 * and so is its slope: nothing gives away where it begins. The release is the same curve turned round.
 */
export function easeSticky({ travel, span, lead = Infinity, tail = Infinity }: StickyRange): StickyCurve {
  let land = Math.max(0, Math.min(span / SPEED, lead));
  let lift = Math.max(0, Math.min(span / SPEED, tail));
  const need = (SPEED - 1) * (land + lift);
  if (need > travel) {
    // Too short a stay for both: they shrink together until they meet.
    const k = need > 0 ? Math.max(0, travel) / need : 0;
    land *= k;
    lift *= k;
  }
  const settled = (SPEED - 1) * land;
  const leaving = travel - (SPEED - 1) * lift;
  const gap = (t: number) => Math.min(SPEED * t, 1) - ease(t);
  return {
    from: -land,
    to: travel + lift,
    settled,
    leaving,
    travel,
    rounds: land + lift > 1,
    at(x) {
      if (land > 0 && x > -land && x < settled) return land * gap((x + land) / (SPEED * land));
      if (lift > 0 && x > leaving && x < travel + lift) return -lift * gap((travel + lift - x) / (SPEED * lift));
      return 0;
    },
  };
}

/** The curve as keyframes from `from` to `to`. The points where sticky itself turns are always among them. */
export function easeFrames(c: StickyCurve, steps = 40): Keyframe[] {
  const xs = new Set([c.from, 0, c.settled, c.leaving, c.travel, c.to]);
  for (const [a, b] of [[c.from, c.settled], [c.leaving, c.to]]) for (let i = 1; i < steps; i++) xs.add(a + ((b - a) * i) / steps);
  return [...xs]
    .filter((x) => x >= c.from && x <= c.to)
    .sort((a, b) => a - b)
    .map((x) => ({ offset: Math.min(1, Math.max(0, (x - c.from) / (c.to - c.from))), translate: `0 ${c.at(x).toFixed(3)}px` }));
}
