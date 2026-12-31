/** @registry part-of="page-portal" */
/** The way through a door, in px of the window it plays in. Plain arithmetic: no DOM. */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View {
  w: number;
  h: number;
}
/** Corner radii: top left, top right, bottom right, bottom left. */
export type Corners = [number, number, number, number];
/** The page as one picture (`scale`, then moved by `x` and `y` from the corner of the window), and the opening in it. */
export interface Shot {
  scale: number;
  x: number;
  y: number;
  box: Box;
}

// Adapted from koettehq/portico (MIT, Copyright (c) 2026 Koette) src/camera.ts at 90538ba. Modified by some-uiux.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Distance from a point to a box with rounded corners, below 0 inside. A corner may be taller than half the box. */
function outside(px: number, py: number, box: Box, corners: Corners) {
  const x = px - box.x;
  const y = py - box.y;
  let d = Math.max(-x, x - box.w, -y, y - box.h);
  corners.forEach((r, i) => {
    const cx = i === 1 || i === 2 ? x - (box.w - r) : r - x;
    const cy = i > 1 ? y - (box.h - r) : r - y;
    if (r && cx > 0 && cy > 0) d = Math.max(d, Math.hypot(cx, cy) - r);
  });
  return d;
}

const centred = (box: Box, view: View, k: number): Box => ({ x: (view.w - box.w * k) / 2, y: (view.h - box.h * k) / 2, w: box.w * k, h: box.h * k });

/** How much closer the camera has to come before the opening is all there is to see. */
export function reach(box: Box, view: View, corners: Corners) {
  let k = Math.max(view.w / box.w, view.h / box.h);
  for (let i = 0; i < 48; i++) {
    const wide = corners.map((r) => r * k) as Corners;
    const door = centred(box, view, k);
    if ([[0, 0], [view.w, 0], [view.w, view.h], [0, view.h]].every(([x, y]) => outside(x!, y!, door, wide) < -2)) break;
    k *= 1.07;
  }
  return Math.max(1.02, k);
}

/** Speed builds up like someone leaning into a run. */
export const push = (t: number) => clamp(t) ** 1.9;

/** Keeps the page over the window: `at` moved so that a side `long` px long, from `from`, leaves no gap. */
const covered = (at: number, from: number, long: number, room: number) => (long < room ? at : clamp(at, room - from - long, -from));

/**
 * The camera at `t` on its way into the opening. `sheet` is the whole page: the camera never looks past its edges, so an opening in
 * a corner comes to the middle only once it is near.
 */
export function approach(box: Box, view: View, full: number, t: number, sheet: Box): Shot {
  const scale = full ** push(t);
  const aim = smooth(t / 0.75);
  const fx = box.x + box.w / 2;
  const fy = box.y + box.h / 2;
  const x = covered(fx + (view.w / 2 - fx) * aim - fx * scale, sheet.x * scale, sheet.w * scale, view.w);
  const y = covered(fy + (view.h / 2 - fy) * aim - fy * scale, sheet.y * scale, sheet.h * scale, view.h);
  return { scale, x, y, box: { x: x + box.x * scale, y: y + box.y * scale, w: box.w * scale, h: box.h * scale } };
}

/**
 * The way out at `t`: an opening onto the new page grows until nothing else is left, and the page comes to meet you. `door` is
 * the opening at the size that just fits the window.
 */
export function emerge(door: Box, view: View, full: number, t: number): Shot {
  const k = 0.03 * (full / 0.03) ** (1 - (1 - clamp(t)) ** 1.7);
  const scale = 1 - 0.2 * (1 - smooth(t)) ** 2;
  return { scale, x: (view.w / 2) * (1 - scale), y: (view.h / 2) * (1 - scale), box: centred(door, view, k) };
}

/** Reads computed radii such as "50%" or "12px 8px", and shrinks them as CSS does when they do not fit. */
export function readCorners(values: string[], w: number, h: number): Corners {
  const [tl = 0, tr = 0, br = 0, bl = 0] = values.map((v) => {
    const n = parseFloat(v) || 0;
    return v.split(" ")[0]!.endsWith("%") ? (n / 100) * Math.min(w, h) : n;
  });
  const fit = Math.min(1, w / (tl + tr || 1), w / (bl + br || 1), h / (tl + bl || 1), h / (tr + br || 1));
  return [tl * fit, tr * fit, br * fit, bl * fit];
}

/** The clip path that shows a layer inside the opening, or everywhere but there. */
export function openingClip(box: Box, corners: Corners, view: View, inside: boolean): string {
  const n = (v: number) => v.toFixed(1);
  if (inside) return `inset(${n(box.y)}px ${n(view.w - box.x - box.w)}px ${n(view.h - box.y - box.h)}px ${n(box.x)}px round ${corners.map((r) => `${n(r)}px`).join(" ")})`;
  const [tl, tr, br, bl] = corners;
  const { x, y, w, h } = box;
  const arc = (r: number, ex: number, ey: number) => `A${n(r)} ${n(r)} 0 0 1 ${n(ex)} ${n(ey)}`;
  return `path(evenodd, "M-9 -9H${n(view.w + 9)}V${n(view.h + 9)}H-9Z M${n(x + tl)} ${n(y)}H${n(x + w - tr)}${arc(tr, x + w, y + tr)}V${n(y + h - br)}${arc(br, x + w - br, y + h)}H${n(x + bl)}${arc(bl, x, y + h - bl)}V${n(y + tl)}${arc(tl, x + tl, y)}Z")`;
}
