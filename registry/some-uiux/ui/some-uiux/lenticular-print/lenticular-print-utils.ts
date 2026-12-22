/** @registry part-of="lenticular-print" */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/lenticular-print at dae24ee. */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How far the last lens trails the first, as a share of one change: a real print never turns all at once, it sweeps across. */
const SWEEP = 0.45;
/** Soft edge between two frames under one lens, as a share of the lens. */
const FEATHER = 0.16;

/** How much of frame `layer` (1 = the second) each lens shows, 0 to 1, with the print turned to `value` (0 to 100). */
export function lensCover(value: number, lenses: number, frames: number, layer: number): number[] {
  // How far along the change from the photo before to this one. Each change starts and ends whole, so a middle photo has a turn of its own.
  const turn = clamp((clamp(value, 0, 100) / 100) * (frames - 1) - (layer - 1), 0, 1) * (1 + SWEEP);
  return Array.from({ length: lenses }, (_, i) => clamp(turn - SWEEP * (lenses > 1 ? i / (lenses - 1) : 0), 0, 1));
}

/** The CSS mask that shows `layer` through the lenses: "none" when all of it shows, null when none does. */
export function lensMask(value: number, lenses: number, frames: number, layer: number): string | null {
  // Thirds do not add up in floating point: a lens within a thousandth of the end is at the end.
  const cover = lensCover(value, lenses, frames, layer).map((c) => (c < 0.001 ? 0 : c > 0.999 ? 1 : c));
  if (cover.every((c) => c <= 0)) return null;
  if (cover.every((c) => c >= 1)) return "none";
  const pct = (n: number) => `${Math.round(n * 1e4) / 100}%`;
  const stops = cover.flatMap((c, i) => {
    const a = i / lenses;
    const b = (i + 1) / lenses;
    if (c <= 0) return [`#0000 ${pct(a)}`, `#0000 ${pct(b)}`];
    if (c >= 1) return [`#000 ${pct(a)}`, `#000 ${pct(b)}`];
    const edge = a + (b - a) * c;
    const soft = ((b - a) * FEATHER) / 2;
    return [`#000 ${pct(a)}`, `#000 ${pct(Math.max(a, edge - soft))}`, `#0000 ${pct(Math.min(b, edge + soft))}`, `#0000 ${pct(b)}`];
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/** What a screen reader hears: "Dawn", or "Dawn 40%, Dusk 60%" in between. */
export function turnText(value: number, labels: readonly string[]): string {
  const last = labels.length - 1;
  const p = (clamp(value, 0, 100) / 100) * last;
  const i = Math.min(last - 1, Math.floor(p));
  const part = Math.round((p - i) * 100);
  if (part <= 0) return labels[i] ?? "";
  if (part >= 100) return labels[i + 1] ?? "";
  return `${labels[i]} ${100 - part}%, ${labels[i + 1]} ${part}%`;
}
