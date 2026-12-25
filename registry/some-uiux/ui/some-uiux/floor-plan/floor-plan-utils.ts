/** @registry part-of="floor-plan" */
/* The plan without React: shapes, the walk from one space to the next, search, and what fits as a label. */

import type { Rect, View } from "../canvas-kit/viewport";

/** `free`, `soon` (free before long), `taken`, `yours`, or `closed`. A space without a state cannot be booked: a kitchen, a stairwell. */
export type SpaceState = "free" | "soon" | "taken" | "yours" | "closed";

interface SpaceBase {
  id: string;
  name: string;
  /** Written on the plan in place of the name, for small spaces: "D4". */
  short?: string;
  /** "Meeting room", "Desk", "Shop". */
  kind?: string;
  state?: SpaceState;
  /** Goes on after the state: "until 14:30", "for Mara". */
  note?: string;
  /** How many people fit. */
  seats?: number;
  features?: readonly string[];
  description?: string;
  /** More words the search finds it by. */
  keywords?: string;
}
/** A rectangle, in any unit you like as long as the whole plan uses the same. */
export interface RectSpace extends SpaceBase {
  x: number;
  y: number;
  w: number;
  h: number;
  points?: undefined;
}
/** Any other shape, corner by corner. */
export interface ShapeSpace extends SpaceBase {
  points: readonly (readonly [number, number])[];
}
export type PlanSpace = RectSpace | ShapeSpace;

export interface PlanMark {
  x: number;
  y: number;
  icon: "stairs" | "lift" | "toilet" | "entrance";
  label: string;
}

export interface PlanFloor {
  id: string;
  name: string;
  spaces: readonly PlanSpace[];
  /** The outer walls, as an SVG path in the units of the plan. */
  walls?: string;
  /** Its bounds, when it has walls that reach further than the spaces. */
  bounds?: Rect;
  marks?: readonly PlanMark[];
}

/** The box around a space. */
export function boxOf(s: PlanSpace): Rect {
  if (!s.points) return { x: Math.min(s.x, s.x + s.w), y: Math.min(s.y, s.y + s.h), w: Math.abs(s.w), h: Math.abs(s.h) };
  const xs = s.points.map((p) => p[0]);
  const ys = s.points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Whether a space can be drawn: it has corners, and all of them are numbers. One that has none is only in the list. */
export const hasShape = (s: PlanSpace) => Object.values(boxOf(s)).every(Number.isFinite);

/** Where its name stands: the middle of a rectangle, the centre of gravity of a shape. */
export function centreOf(s: PlanSpace): { x: number; y: number } {
  const b = boxOf(s);
  if (!s.points) return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  let area = 0;
  let x = 0;
  let y = 0;
  s.points.forEach(([x1, y1], i) => {
    const [x2, y2] = s.points![(i + 1) % s.points!.length]!;
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    x += (x1 + x2) * cross;
    y += (y1 + y2) * cross;
  });
  return area ? { x: x / (3 * area), y: y / (3 * area) } : { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

export const pathOf = (s: PlanSpace) => (s.points ? `M${s.points.map((p) => p.join(" ")).join("L")}Z` : `M${s.x} ${s.y}h${s.w}v${s.h}h${-s.w}Z`);

/** Everything on a floor in one box. */
export function floorBounds(f: PlanFloor): Rect {
  if (f.bounds) return f.bounds;
  const boxes = f.spaces.filter(hasShape).map(boxOf);
  if (!boxes.length) return { x: 0, y: 0, w: 1, h: 1 };
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

/** Row by row from the top, left to right in each: the order of the list and of Home and End. */
export function readingOrder<T extends PlanSpace>(spaces: readonly T[]): T[] {
  const left = spaces.filter(hasShape).map((s) => ({ s, b: boxOf(s) })).sort((a, b) => a.b.y - b.b.y || a.b.x - b.b.x);
  const out: T[] = [];
  while (left.length) {
    // A row is what begins above the middle of its topmost space, and that space itself however flat it is.
    const top = left[0]!;
    const row = left.filter((x) => x === top || x.b.y < top.b.y + top.b.h / 2);
    row.sort((a, b) => a.b.x - b.b.x || a.b.y - b.b.y);
    out.push(...row.map((x) => x.s));
    for (const x of row) left.splice(left.indexOf(x), 1);
  }
  return [...out, ...spaces.filter((s) => !hasShape(s))];
}

export type WalkKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

/** The space next to `from` in a direction: the nearest edge that way, and the one most level with it. Null at the wall. */
export function nextSpace<T extends PlanSpace>(spaces: readonly T[], from: PlanSpace, key: WalkKey): T | null {
  const a = boxOf(from);
  const across = key === "ArrowLeft" || key === "ArrowRight";
  const sign = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  const [ac, bc] = [a.x + a.w / 2, a.y + a.h / 2];
  let best: T | null = null;
  let least = Infinity;
  for (const s of spaces) {
    if (s.id === from.id) continue;
    const b = boxOf(s);
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    if ((across ? cx - ac : cy - bc) * sign <= 0) continue;
    const gap = Math.max(0, across ? (sign > 0 ? b.x - a.x - a.w : a.x - b.x - b.w) : sign > 0 ? b.y - a.y - a.h : a.y - b.y - b.h);
    // How far the two miss each other sideways; none when they share a stretch of wall.
    const miss = Math.max(0, across ? Math.max(b.y - a.y - a.h, a.y - b.y - b.h) : Math.max(b.x - a.x - a.w, a.x - b.x - b.w));
    const beside = miss > 0 || (across ? b.y >= a.y + a.h || b.y + b.h <= a.y : b.x >= a.x + a.w || b.x + b.w <= a.x);
    // More sideways than ahead is another direction.
    const ahead = Math.abs(across ? cx - ac : cy - bc);
    const aside = Math.abs(across ? cy - bc : cx - ac);
    if (beside && aside > ahead) continue;
    const cost = gap + (beside ? miss * 2 + Math.max(a.w, a.h) / 2 : 0) + aside * 0.15;
    if (cost < least) {
      least = cost;
      best = s;
    }
  }
  return best;
}

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Spaces that hold every word of `text`, on any floor. Those whose name begins with it come first. */
export function findSpaces(floors: readonly PlanFloor[], text: string): { floor: PlanFloor; space: PlanSpace }[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  const all = floors.flatMap((floor) => readingOrder(floor.spaces).map((space) => ({ floor, space })));
  if (!words.length) return all;
  const start = plain(text.trim());
  return all
    .filter(({ space: s }) => {
      const hay = plain([s.name, s.short, s.kind, s.keywords, ...(s.features ?? [])].filter(Boolean).join(" "));
      return words.every((w) => hay.includes(w));
    })
    .map((r, i) => ({ r, i, first: plain(r.space.name).startsWith(start) || plain(r.space.short ?? "") === start }))
    .sort((a, b) => Number(b.first) - Number(a.first) || a.i - b.i)
    .map((x) => x.r);
}

/** What is written on a space at a zoom: the name on as few and as even lines as it needs, the short name, or nothing when neither fits. */
export function labelFor(s: PlanSpace, k: number, font = 12): string[] {
  const b = boxOf(s);
  const w = b.w * k - 8;
  const rows = Math.min(3, Math.floor((b.h * k - 4) / (font * 1.25)));
  const wide = (t: string) => t.length * font * 0.58;
  const words = s.name.split(" ");
  for (let n = 1; n <= Math.min(rows, words.length); n++) {
    // The narrowest width that takes the words on n lines, tried from the longest word up.
    for (let max = Math.max(...words.map((x) => x.length)); wide("x".repeat(max)) <= w; max++) {
      const lines: string[] = [];
      for (const word of words) {
        const last = lines.at(-1);
        if (last !== undefined && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      if (lines.length <= n) return lines;
    }
  }
  return rows > 0 && s.short && wide(s.short) <= w ? [s.short] : [];
}

/** Keeps the middle of the window over the plan, so it cannot be pushed out of sight. */
export function holdView(v: View, bounds: Rect, size: { w: number; h: number }): View {
  const cx = Math.min(bounds.x + bounds.w, Math.max(bounds.x, (size.w / 2 - v.x) / v.k));
  const cy = Math.min(bounds.y + bounds.h, Math.max(bounds.y, (size.h / 2 - v.y) / v.k));
  return { k: v.k, x: size.w / 2 - cx * v.k, y: size.h / 2 - cy * v.k };
}

/** The view that shows the whole floor, with room for the zoom controls under it. */
export function fitFloor(bounds: Rect, size: { w: number; h: number }): View {
  const [side, bottom] = [20, 60];
  const k = Math.max(0.001, Math.min((size.w - side * 2) / Math.max(1e-6, bounds.w), (size.h - side - bottom) / Math.max(1e-6, bounds.h)));
  return { k, x: (size.w - bounds.w * k) / 2 - bounds.x * k, y: side + (size.h - side - bottom - bounds.h * k) / 2 - bounds.y * k };
}
