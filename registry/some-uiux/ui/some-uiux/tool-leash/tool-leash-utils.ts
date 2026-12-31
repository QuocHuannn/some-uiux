/* Where the tools hang and lie, and the drawing of a cord. No React. */

export const STAGE = 292;
/** Where every cord starts: the lower edge of the agent. */
export const HUB_Y = 50;
/** The line the cut off tools lie on. */
export const SHELF_Y = 244;
export const TILE = 48;

const f = (n: number) => Math.round(n * 10) / 10;

export interface Hang {
  /** Share of the width, 0 to 1. */
  share: number;
  /** Middle of the tile while it hangs. */
  y: number;
  /** Where its cord starts, in px beside the middle of the agent. */
  from: number;
}

/** Tools side by side on a shallow arc, the outer ones a little higher. */
export function hang(count: number): Hang[] {
  return Array.from({ length: count }, (_, i) => {
    const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const reach = count <= 2 ? 0.18 : count === 3 ? 0.3 : 0.41;
    return { share: f((0.5 + u * reach) * 1000) / 1000, y: f(168 - 26 * u * u), from: f(u * Math.min(16, 5 * (count - 1))) };
  });
}

/** A number from 0 to 1 that stays the same for the same tool. */
export const chance = (i: number, n: number) => {
  const x = Math.sin(i * 91.7 + n * 47.3) * 9137.77;
  return x - Math.floor(x);
};

/** The cord from the agent to a tool: nearly taut, lagging a little behind a tool that swings. */
export function cord(hx: number, hy: number, tx: number, ty: number, lag: number): string {
  const mx = (hx + tx) / 2 - lag;
  const my = (hy + ty) / 2 + 12;
  return `M${f(hx)} ${f(hy)}Q${f(mx)} ${f(my)} ${f(tx)} ${f(ty)}`;
}

/** What is left on the agent after a cut: a short end hanging at `angle` (from straight down), `length` px long. */
export function stub(hx: number, hy: number, angle: number, length: number): string {
  const x = hx + Math.sin(angle) * length;
  const y = hy + Math.cos(angle) * length;
  // The tip lags behind the root, so it bends while it swings.
  return `M${f(hx)} ${f(hy)}Q${f(hx + Math.sin(angle * 0.35) * length * 0.55)} ${f(hy + Math.cos(angle * 0.35) * length * 0.55)} ${f(x)} ${f(y)}`;
}

/** What is left on the tool: an end that falls over to one side. */
export function tail(x: number, y: number, side: number, length: number): string {
  return `M${f(x)} ${f(y)}q${f(side * length * 0.15)} ${f(-length * 0.75)} ${f(side * length * 0.7)} ${f(-length * 0.55)}t${f(side * length * 0.42)} ${f(length * 0.4)}`;
}

/** Where a bead is on the cord at `t`, 0 at the agent and 1 at the tool. */
export function onCord(hx: number, hy: number, tx: number, ty: number, lag: number, t: number): { x: number; y: number } {
  const mx = (hx + tx) / 2 - lag;
  const my = (hy + ty) / 2 + 12;
  const u = 1 - t;
  return { x: f(u * u * hx + 2 * u * t * mx + t * t * tx), y: f(u * u * hy + 2 * u * t * my + t * t * ty) };
}
