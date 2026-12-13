/** @registry part-of="knob" */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/primitives/knob/core.ts @655ee1d.
   The parameter math the knob and the fader share: a linear or log scale, the step grid, key and wheel notches, the dial's
   sweep and arcs, and reading a typed value ("-6 dB", "2.5k", "1,5"). Pure functions, no DOM. */

export type ParamScale = "linear" | "log";

/** The dial's dead zone at the bottom: the sweep runs clockwise from bottom-left to bottom-right. */
const GAP_DEG = 36;
/** Rotation at `min`, in degrees clockwise from 12 o'clock. */
export const START_ANGLE = -180 + GAP_DEG;
/** Degrees travelled from `min` to `max`. */
export const SWEEP_ANGLE = 360 - 2 * GAP_DEG;

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

/** Digits after the point in `n`, so 0.1 + 0.2 lands on 0.3, not 0.30000000000000004. */
export function decimals(n: number) {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return (s.split(".")[1] ?? "").length;
}

/** Nearest value on the step grid that starts at `min`, kept inside min…max. */
export function snap(v: number, min: number, max: number, step: number) {
  if (!Number.isFinite(v)) return min;
  if (!(step > 0)) return clamp(v, min, max);
  const n = Math.round((v - min) / step);
  return clamp(Number((min + n * step).toFixed(Math.min(20, decimals(step) + decimals(min)))), min, max);
}

/** A log scale needs a range above zero; anything else reads as linear. */
export function scaleOf(scale: ParamScale | undefined, min: number, max: number): ParamScale {
  return scale === "log" && min > 0 && max > min ? "log" : "linear";
}

/** Where `v` sits along the travel, 0 at `min` to 1 at `max`. */
export function fractionOf(v: number, min: number, max: number, scale: ParamScale = "linear") {
  if (max === min) return 0;
  const c = clamp(v, min, max);
  if (scaleOf(scale, min, max) === "log") return Math.log(c / min) / Math.log(max / min);
  return (c - min) / (max - min);
}

/** The value at a share of the travel (0…1), before snapping. */
export function valueAtFraction(f: number, min: number, max: number, scale: ParamScale = "linear") {
  const t = clamp(f, 0, 1);
  if (scaleOf(scale, min, max) === "log") return min * Math.pow(max / min, t);
  return min + t * (max - min);
}

export interface ParamRange {
  min: number;
  max: number;
  step: number;
  largeStep: number;
  scale: ParamScale;
}

/**
 * The value one notch from `v` (a key or a wheel click): a step or a large step on a linear scale; on a log scale 1% or
 * 10% of the travel, and always at least one step so a fine grid still moves.
 */
export function notch(v: number, dir: 1 | -1, large: boolean, r: ParamRange) {
  if (scaleOf(r.scale, r.min, r.max) === "linear") return snap(v + dir * (large ? r.largeStep : r.step), r.min, r.max, r.step);
  const next = valueAtFraction(fractionOf(v, r.min, r.max, "log") + dir * (large ? 0.1 : 0.01), r.min, r.max, "log");
  const snapped = snap(next, r.min, r.max, r.step);
  return snapped === snap(v, r.min, r.max, r.step) ? snap(v + dir * r.step, r.min, r.max, r.step) : snapped;
}

/** The value a key moves to, or null for keys the control ignores. Up and Right raise the value. */
export function keyValue(key: string, shift: boolean, v: number, r: ParamRange): number | null {
  switch (key) {
    case "ArrowUp":
    case "ArrowRight":
      return notch(v, 1, shift, r);
    case "ArrowDown":
    case "ArrowLeft":
      return notch(v, -1, shift, r);
    case "PageUp":
      return notch(v, 1, true, r);
    case "PageDown":
      return notch(v, -1, true, r);
    case "Home":
      return r.min;
    case "End":
      return r.max;
    default:
      return null;
  }
}

/** The value a fresh control holds and a reset returns to when no default is given: the middle of the travel, on the grid. */
export function middleOf(r: Pick<ParamRange, "min" | "max" | "step" | "scale">) {
  return snap(valueAtFraction(0.5, r.min, r.max, r.scale), r.min, r.max, r.step);
}

/** Rotation for a share of the travel, in degrees clockwise from 12 o'clock. */
export const angleAt = (f: number) => START_ANGLE + clamp(f, 0, 1) * SWEEP_ANGLE;

/** A point `r` from (cx, cy) at a share of the sweep. */
export function pointAt(cx: number, cy: number, r: number, f: number) {
  const a = (angleAt(f) * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

/** The `d` of an arc along the sweep between two shares, or null when there is nothing to draw. */
export function arcPath(cx: number, cy: number, r: number, from: number, to: number): string | null {
  const a = Math.min(from, to);
  const b = Math.max(from, to);
  if (b - a < 0.001) return null;
  const p = pointAt(cx, cy, r, a);
  const q = pointAt(cx, cy, r, b);
  const large = (b - a) * SWEEP_ANGLE > 180 ? 1 : 0;
  const f = (n: number) => Math.round(n * 1000) / 1000;
  return `M ${f(p.x)} ${f(p.y)} A ${r} ${r} 0 ${large} 1 ${f(q.x)} ${f(q.y)}`;
}

const NUMBER = /([-+\u2212]?)\s*(\d+(?:[.,]\d+)?|[.,]\d+)\s*([kKmM]?)/;

/**
 * A typed value read as a number: "-6 dB", "−6", "2.5k" (2500), "1,5", "440 Hz". Null for text with no number in it. The
 * unit after the number is ignored apart from k (thousand) and m (thousandth). Pass `parseValue` for anything richer.
 */
export function parseTyped(text: string): number | null {
  const m = NUMBER.exec(text.trim());
  if (!m) return null;
  const n = Number((m[2] ?? "").replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const sign = m[1] === "-" || m[1] === "\u2212" ? -1 : 1;
  const unit = m[3] === "k" || m[3] === "K" ? 1000 : m[3] === "m" ? 0.001 : 1;
  return sign * n * unit;
}

/** "Type a value from 0 to 100." with the control's own formatting. */
export function rangeHint(min: number, max: number, format: (v: number) => string) {
  return `Type a value from ${format(min)} to ${format(max)}.`;
}
