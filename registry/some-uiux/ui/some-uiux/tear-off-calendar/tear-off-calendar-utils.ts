/* Days as ISO dates, and a sheet of paper as numbers: how it hangs, tears and falls. No React, no DOM. */

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const utc = (date: string) => {
  const [y = 2000, m = 1, d = 1] = date.split("-").map(Number);
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return t;
};

/** "2027-02-14", `n` days on. */
export function shiftDay(date: string, n: number): string {
  const t = utc(date);
  t.setUTCDate(t.getUTCDate() + n);
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export const dayNumber = (date: string) => Math.round(utc(date).getTime() / 86_400_000);
/** 0 is Sunday. */
export const weekdayOf = (date: string) => utc(date).getUTCDay();
/** Noon in UTC, for formatting with timeZone "UTC". */
export const noon = (date: string) => new Date(utc(date).getTime() + 43_200_000);
/** Leaves left in the year, this one included. */
export const daysLeft = (date: string) => dayNumber(`${date.slice(0, 4)}-12-31`) - dayNumber(date) + 1;

/** Today's date in a zone, or on the device. */
export function todayIn(timeZone?: string, now = Date.now()): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, calendar: "gregory", numberingSystem: "latn", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year!.padStart(4, "0")}-${p.month}-${p.day}`;
}

/* ── Paper ── */

/** Where the sheet is drawn: moved by x and y, turned by `turn` degrees about the point it is held at. */
export interface Pose {
  x: number;
  y: number;
  turn: number;
}

/** How far a hand has to pull before the glue gives, in px. */
export const TEAR_AT = 64;
const MOST_TURN = 7;

/**
 * Still on the glue: it opens from the side it is pulled at and hangs on the opposite corner, a little further with
 * every pixel but less and less. `hold` is where the hand is, from the middle of the top edge.
 */
export function hangingPose(pull: number, hold: { x: number; y: number }, width: number): Pose {
  const side = hold.x < 0 ? -1 : 1;
  const turn = side * MOST_TURN * Math.sin((Math.min(1, Math.max(0, pull) / TEAR_AT) * Math.PI) / 2);
  const a = (turn * Math.PI) / 180;
  // The corner that still holds must not move.
  const cx = (-side * width) / 2 - hold.x;
  const cy = -hold.y;
  return { x: cx - (cx * Math.cos(a) - cy * Math.sin(a)), y: cy - (cx * Math.sin(a) + cy * Math.cos(a)), turn };
}

export interface Fall extends Pose {
  vx: number;
  vy: number;
  /** Degrees per second. */
  spin: number;
  /** Seconds since it was let go. */
  t: number;
}

const GRAVITY = 2400;
/** Air holds a sheet: it soon stops getting faster. */
const DRAG = 2.6;
const STEP = 1 / 240;

/**
 * A loose sheet, `ms` later. It drops, and the air pushes it from one side to the other while it leans into the way it
 * goes. Small fixed steps, so a slow frame lands where many fast ones do.
 */
export function fallOn(from: Fall, ms: number, lean: 1 | -1): Fall {
  let { x, y, turn, vx, vy, spin, t } = from;
  for (let left = ms / 1000; left > 1e-6; left -= STEP) {
    const dt = Math.min(STEP, left);
    const sway = Math.sin(t * 5.2 + (lean === 1 ? 0 : Math.PI));
    vx += (sway * 900 - vx * DRAG) * dt;
    vy += (GRAVITY - vy * DRAG) * dt;
    // Edge on it slips, flat it is held: the turn follows the sway like a leaf.
    spin += ((sway * 26 + lean * 9 - turn) * 30 - spin * 5) * dt;
    x += vx * dt;
    y += vy * dt;
    turn += spin * dt;
    t += dt;
  }
  return { x, y, turn, vx, vy, spin, t };
}

/** The ragged edge a sheet keeps where the glue was: a polygon for clip-path, the same one every time. */
export const TORN = `polygon(${Array.from({ length: 41 }, (_, i) => `${i * 2.5}% ${[1.1, 2.4, 0.6, 1.9, 0.2, 1.5, 2.1, 0.9][(i * 5) % 8]}%`).join(", ")}, 100% 100%, 0% 100%)`;
/** What stays on the glue: the other side of the same rip. */
export const SCRAP = `polygon(0% 0%, 100% 0%, ${Array.from({ length: 41 }, (_, i) => `${100 - i * 2.5}% ${[45, 90, 30, 70, 100, 40, 80, 55][(i * 3) % 8]}%`).join(", ")})`;
