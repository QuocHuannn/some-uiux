/** @registry part-of="photo-reflow" */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/photo-reflow at dae24ee. */

export type ReflowLayout = "mosaic" | "feature" | "row";

/** A box: fractions of the frame in a plan, px once measured. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `n` equal boxes side by side in a band of the frame. */
const band = (n: number, x: number, y: number, w: number, h: number): Box[] => Array.from({ length: n }, (_, i) => ({ x: x + (w * i) / n, y, w: w / n, h }));

/**
 * Where each of `n` photos sits, as fractions of the frame, in the order given. The lead has the large place and the
 * others keep their order around it. `narrow` is the plan for a phone: the large place goes on top.
 */
export function reflowBoxes(n: number, layout: ReflowLayout, lead: number, narrow = false): Box[] {
  if (n < 1) return [];
  if (n === 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  const rest = n - 1;
  let large: Box;
  let small: Box[];
  if (layout === "row") {
    // Even columns with a wider one for the lead; stacked bands on a phone, where a column would be a sliver.
    const unit = 1 / (rest + 2.4);
    const sizes = Array.from({ length: n }, (_, i) => (i === lead ? unit * 2.4 : unit));
    let at = 0;
    return sizes.map((s) => {
      const box = narrow ? { x: 0, y: at, w: 1, h: s } : { x: at, y: 0, w: s, h: 1 };
      at += s;
      return box;
    });
  }
  if (layout === "feature") {
    const h = narrow ? 0.76 : 0.74;
    large = { x: 0, y: 0, w: 1, h };
    small = band(rest, 0, h, 1, 1 - h);
  } else {
    // Mosaic: the others fill two rows beside the lead (or under it on a phone), the longer row first.
    const top = Math.ceil(rest / 2);
    const [x, y, w, h] = narrow ? [0, 0.52, 1, 0.48] : [0.5, 0, 0.5, 1];
    large = narrow ? { x: 0, y: 0, w: 1, h: 0.52 } : { x: 0, y: 0, w: 0.5, h: 1 };
    small = rest === 1 ? band(1, x, y, w, h) : [...band(top, x, y, w, h / 2), ...band(rest - top, x, y + h / 2, w, h / 2)];
  }
  let k = 0;
  return Array.from({ length: n }, (_, i) => (i === lead ? large : small[k++]!));
}

export const mixBox = (a: Box, b: Box, t: number): Box => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });

/** The same place and size, to the nearest half px. */
export const sameBox = (a: Box, b: Box | undefined) => !!b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) < 0.5;

/** The picture's size and offset when it covers `box`, cropped around its focus point: what object-fit: cover draws. */
export function coverIn(photo: { width: number; height: number; focus?: readonly [number, number] }, box: Box): Box {
  const k = Math.max(box.w / photo.width, box.h / photo.height);
  const w = photo.width * k;
  const h = photo.height * k;
  return { w, h, x: ((box.w - w) * (photo.focus?.[0] ?? 50)) / 100, y: ((box.h - h) * (photo.focus?.[1] ?? 50)) / 100 };
}
