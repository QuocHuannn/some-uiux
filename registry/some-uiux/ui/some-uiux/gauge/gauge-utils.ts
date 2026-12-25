export type GaugeVariant = "circle" | "arc" | "semicircle";
export type GaugeTone = "accent" | "info" | "success" | "warning" | "danger";

export interface GaugeThreshold {
  /** The zone starts here and runs up to the next threshold (or max). */
  from: number;
  tone: GaugeTone;
  /** Shown under the value and read out with it, so the zone never rests on colour alone: "Normal", "High". */
  label: string;
}

// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/gauge.tsx @8385bba.

/** Start and end angle of each shape, in degrees clockwise from 12 o'clock. */
export const GAUGE_ANGLES: Record<GaugeVariant, [number, number]> = {
  circle: [0, 360],
  arc: [-135, 135],
  semicircle: [-90, 90],
};

export function polar(r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: r * Math.sin(a), y: -r * Math.cos(a) };
}

const fx = (n: number) => Number(n.toFixed(3));

/** The arc from `a0` to `a1` around (0, 0). A full turn is drawn as two halves: an arc whose ends meet draws nothing. */
export function arcPath(r: number, a0: number, a1: number) {
  const span = a1 - a0;
  const s = polar(r, a0);
  if (span >= 360) {
    const m = polar(r, a0 + 180);
    return `M ${fx(s.x)} ${fx(s.y)} A ${r} ${r} 0 0 1 ${fx(m.x)} ${fx(m.y)} A ${r} ${r} 0 0 1 ${fx(s.x)} ${fx(s.y)}`;
  }
  const e = polar(r, a1);
  return `M ${fx(s.x)} ${fx(s.y)} A ${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${fx(e.x)} ${fx(e.y)}`;
}

/** The tight box around the stroked arc (round caps included), so a semicircle is half as tall as a circle. */
export function arcBounds(r: number, stroke: number, a0: number, a1: number) {
  const pts = [polar(r, a0), polar(r, a1)];
  for (let k = Math.ceil(a0 / 90); k * 90 <= a1; k++) pts.push(polar(r, k * 90));
  const h = stroke / 2;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs) - h;
  const minY = Math.min(...ys) - h;
  return { minX, minY, width: Math.max(...xs) + h - minX, height: Math.max(...ys) + h - minY };
}

/** Where `v` sits between min and max, 0…1. */
export function gaugeFraction(v: number, min: number, max: number) {
  if (!(max > min)) return 1;
  return Math.min(1, Math.max(0, (v - min) / (max - min)));
}

/** The zone `v` falls in: the last threshold whose `from` it has reached, or none below the first. */
export function zoneFor(v: number, thresholds: readonly GaugeThreshold[] | undefined) {
  if (!thresholds?.length) return undefined;
  let hit: GaugeThreshold | undefined;
  for (const t of [...thresholds].sort((a, b) => a.from - b.from)) if (v >= t.from) hit = t;
  return hit;
}
