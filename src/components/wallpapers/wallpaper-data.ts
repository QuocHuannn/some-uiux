/**
 * The wallpaper set and the maker's state: patterns, palettes, sizes, the curated presets and the URL hash codec.
 * Everything here is plain data and pure functions, the same on the server and the client, so a preset's links and
 * swatches render identically in both.
 */

export const PATTERNS = ["aurora", "waves", "silk", "clouds", "dunes", "horizon", "ripple", "orbs"] as const;
export type Pattern = (typeof PATTERNS)[number];
export const PATTERN_LABELS: Record<Pattern, string> = {
  aurora: "Aurora curtains",
  waves: "Diagonal waves",
  silk: "Silk ribbons",
  clouds: "Drifting clouds",
  dunes: "Layered dunes",
  horizon: "Rising horizon",
  ripple: "Ripple rings",
  orbs: "Soft orbs",
};

export const DITHERS = ["bayer8", "bayer4", "grain", "scatter"] as const;
export type Dither = (typeof DITHERS)[number];
export const DITHER_LABELS: Record<Dither, string> = { bayer8: "Bayer 8", bayer4: "Bayer 4", grain: "Grain", scatter: "Scatter" };

export const DOTS = ["square", "round", "pixel"] as const;
export type DotShape = (typeof DOTS)[number];
export const DOT_LABELS: Record<DotShape, string> = { square: "Square", round: "Round", pixel: "Pixel" };

export type Mode = "dark" | "light";

/** Four colours: the background, then the dots' ramp from dim light (low) to bright light (high). */
export type Colors = readonly [bg: string, low: string, mid: string, high: string];

export interface Palette {
  id: string;
  label: string;
  dark: Colors;
  light: Colors;
}

/** Our palettes, each as a dark and a light ramp. Violet is the site's accent (#7c6cff); Signal is the flows mark. */
export const PALETTES: readonly Palette[] = [
  { id: "violet", label: "Violet", dark: ["#0c0a17", "#2a2163", "#7c6cff", "#e4deff"], light: ["#f7f5ff", "#cfc7ff", "#7c6cff", "#2a1f6e"] },
  { id: "sea", label: "Sea", dark: ["#04131a", "#0c4a57", "#25a89f", "#c9fff0"], light: ["#f0faf9", "#a8e3dc", "#1f9a92", "#0b3d47"] },
  { id: "ember", label: "Ember", dark: ["#140806", "#5c1b0d", "#e2582a", "#ffd4a3"], light: ["#fff6f0", "#ffc9a8", "#e2582a", "#5c1b0d"] },
  { id: "sand", label: "Sand", dark: ["#15110b", "#5b4526", "#cf9b55", "#f8e6c4"], light: ["#faf5eb", "#e8cfa3", "#c08a45", "#4f3b1f"] },
  { id: "dusk", label: "Dusk", dark: ["#110914", "#55275c", "#e0708f", "#ffdcc6"], light: ["#fdf4f6", "#f4c0cf", "#d0567a", "#4a2050"] },
  { id: "moss", label: "Moss", dark: ["#090d07", "#2c4419", "#8cba48", "#e6f4c6"], light: ["#f6f9ef", "#cde3a6", "#78a63a", "#2c4419"] },
  { id: "signal", label: "Signal", dark: ["#120607", "#5a1418", "#e0474f", "#ffd1d3"], light: ["#fbf6f5", "#f2b8bb", "#c8323a", "#4a0f13"] },
  { id: "glacier", label: "Glacier", dark: ["#060b12", "#1e3a55", "#6fa8d6", "#e3f1ff"], light: ["#f3f7fb", "#bcd6ec", "#5b93c4", "#1b3550"] },
  { id: "graphite", label: "Graphite", dark: ["#0a0a0a", "#3a3a3a", "#9a9a9a", "#f4f4f4"], light: ["#f6f6f4", "#c9c9c4", "#6f6f6a", "#1a1a18"] },
  { id: "paper", label: "Paper", dark: ["#16130f", "#4a4235", "#a8987c", "#f1e8d6"], light: ["#f4efe4", "#d9cdb4", "#8a7a5c", "#231d14"] },
];

export const CUSTOM = "custom";

/** Output sizes in px. Custom sizes are clamped to MIN_SIDE..MAX_SIDE. */
export const SIZES = [
  { id: "laptop", label: "Laptop", w: 2560, h: 1600 },
  { id: "4k", label: "4K", w: 3840, h: 2160 },
  { id: "ultrawide", label: "Ultrawide", w: 5120, h: 2160 },
  { id: "phone", label: "Phone", w: 1290, h: 2796 },
] as const;
export const DESKTOP = SIZES[1];
export const PHONE = SIZES[3];
/** The set's preview files in public/wallpapers (`<id>-desktop.webp`, `<id>-phone.webp`), written by scripts/gen-wallpapers.mjs. */
export const THUMB = { desktop: { w: 800, h: 450 }, phone: { w: 320, h: 694 } } as const;
export const MIN_SIDE = 320;
export const MAX_SIDE = 7680;

/** Everything one wallpaper needs. Two equal states draw the same picture, pixel for pixel. */
export interface WallpaperState {
  pattern: Pattern;
  /** A palette id, or "custom" for `colors`. */
  palette: string;
  mode: Mode;
  /** The colours when `palette` is "custom". */
  colors: Colors;
  dither: Dither;
  /** Colours every dot picks from, background to high light: 2 is two-tone, 8 is smooth. 2 to 8. */
  levels: number;
  dot: DotShape;
  /** Dot size: about this many px on a 1500 px-wide screen, scaled with the picture (see cellSize). 1.5 to 8. */
  size: number;
  /** Feature size: above 1 the light's shapes grow, below 1 they shrink. 0.5 to 2.5. */
  scale: number;
  /** Rotation of the light in degrees, -180 to 180. */
  angle: number;
  /** Where in its drift the light is caught, 0 to 100. */
  flow: number;
  /** Light gain, 0.5 to 1.6. */
  light: number;
  /** 1 to 9999: shifts the phases and the noise. */
  seed: number;
  w: number;
  h: number;
}

export interface Preset extends Omit<WallpaperState, "w" | "h" | "colors"> {
  id: string;
  name: string;
  /** One line about the picture, for the card's alt text. */
  alt: string;
  /** Where the card's loupe looks, in % of the desktop preview: somewhere the dither shows. */
  loupe: readonly [number, number];
}

const base = { dither: "bayer8", levels: 5, dot: "square", size: 3, scale: 1, angle: 0, flow: 20, light: 1 } as const;

/** The curated set: every one drawn from these few numbers, for desktop and phone alike. */
export const PRESETS: readonly Preset[] = [
  { ...base, id: "aurora", loupe: [64, 38], name: "Aurora", pattern: "aurora", palette: "violet", mode: "dark", seed: 7, flow: 34, alt: "Violet aurora curtains hanging over a near-black sky" },
  { ...base, id: "tide", loupe: [42, 48], name: "Tide", pattern: "waves", palette: "sea", mode: "dark", seed: 12, angle: -8, scale: 1.2, alt: "Teal diagonal swells rolling across a deep sea" },
  { ...base, id: "ember", loupe: [50, 72], name: "Ember", pattern: "horizon", palette: "ember", mode: "dark", seed: 31, light: 1.1, alt: "An orange glow rising from the bottom edge into dark red" },
  { ...base, id: "dunes", loupe: [46, 58], name: "Dunes", pattern: "dunes", palette: "sand", mode: "light", seed: 5, flow: 48, alt: "Layered sand dunes in warm browns on a pale sky" },
  { ...base, id: "silk", loupe: [40, 50], name: "Silk", pattern: "silk", palette: "dusk", mode: "dark", seed: 22, angle: 18, alt: "Pink and plum ribbons flowing like silk across the dark" },
  { ...base, id: "moss", loupe: [28, 34], name: "Moss", pattern: "clouds", palette: "moss", mode: "dark", seed: 3, scale: 1.4, dither: "bayer4", alt: "Soft green cloud banks over a dark forest floor" },
  { ...base, id: "signal", loupe: [30, 42], name: "Signal", pattern: "ripple", palette: "signal", mode: "light", seed: 9, scale: 1.1, alt: "Red ripple rings from two sources crossing on off-white" },
  { ...base, id: "glacier", loupe: [42, 46], name: "Glacier", pattern: "silk", palette: "glacier", mode: "light", seed: 41, angle: -24, scale: 1.3, dot: "round", alt: "Pale blue ribbons like streaks of ice on white" },
  { ...base, id: "graphite", loupe: [36, 56], name: "Graphite", pattern: "waves", palette: "graphite", mode: "dark", seed: 17, angle: 30, dither: "grain", alt: "Grey swells in grainy dots on black" },
  { ...base, id: "paper", loupe: [52, 48], name: "Paper", pattern: "clouds", palette: "paper", mode: "light", seed: 28, scale: 0.9, dither: "scatter", alt: "Ink clouds scattered over warm paper" },
  { ...base, id: "bloom", loupe: [60, 62], name: "Bloom", pattern: "orbs", palette: "violet", mode: "light", seed: 14, scale: 1.1, dot: "round", alt: "Soft violet orbs blooming on pale lavender" },
  { ...base, id: "nightfall", loupe: [30, 62], name: "Nightfall", pattern: "aurora", palette: "glacier", mode: "dark", seed: 52, angle: 180, flow: 62, alt: "Blue aurora light rising from the bottom of a night sky" },
];

export function paletteById(id: string): Palette | undefined {
  return PALETTES.find((p) => p.id === id);
}

/** The colours a state draws with: its palette's ramp for its mode, or its own colours when custom. */
export function colorsOf(s: Pick<WallpaperState, "palette" | "mode" | "colors">): Colors {
  return paletteById(s.palette)?.[s.mode] ?? s.colors;
}

/** Swaps a custom ramp end for end, so a dark custom set turns light and back. */
export function invertColors([bg, low, mid, high]: Colors): Colors {
  return [high, mid, low, bg];
}

export function stateOf(p: Preset, w: number, h: number): WallpaperState {
  const { pattern, palette, mode, dither, levels, dot, size, scale, angle, flow, light, seed } = p;
  const s = { pattern, palette, mode, dither, levels, dot, size, scale, angle, flow, light, seed, w, h };
  return { ...s, colors: colorsOf({ ...s, colors: PALETTES[0]!.dark }) };
}

export const DEFAULT_STATE: WallpaperState = stateOf(PRESETS[0]!, DESKTOP.w, DESKTOP.h);

/**
 * The dot pitch in px for a picture: `size` px on a picture of 1500 px geometric mean (about a 1500 x 1500 area),
 * so a 4K desktop gets 6 px dots and a phone 4 px, and the dots cover the same share of any screen. At least 2.
 */
export function cellSize(size: number, w: number, h: number): number {
  return Math.max(2, Math.round((size * Math.sqrt(w * h)) / 1500));
}

/** The file name of a download. */
export function fileName(name: string, w: number, h: number): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wallpaper";
  return `some-uiux-${slug}-${w}x${h}.png`;
}

/* ── URL hash: #maker?pattern=aurora&palette=violet&… ── */

export const HASH_PREFIX = "#maker?";

const HEX = /^#?[0-9a-f]{6}$/i;
const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, step: number) => Math.round(v / step) * step;
const pick = <T extends string>(list: readonly T[], v: string | null, fallback: T): T => (list as readonly string[]).includes(v ?? "") ? (v as T) : fallback;
const num = (v: string | null, fallback: number, lo: number, hi: number, step: number) => {
  const n = v === null || v.trim() === "" ? NaN : Number(v);
  return Number.isFinite(n) ? clampN(round(n, step), lo, hi) : fallback;
};

/** Ranges and steps of the numeric fields, shared by the sliders and the hash parser. */
export const RANGES = {
  size: { min: 1.5, max: 8, step: 0.5 },
  scale: { min: 0.5, max: 2.5, step: 0.05 },
  angle: { min: -180, max: 180, step: 1 },
  flow: { min: 0, max: 100, step: 1 },
  light: { min: 0.5, max: 1.6, step: 0.05 },
  levels: { min: 2, max: 8, step: 1 },
  seed: { min: 1, max: 9999, step: 1 },
} as const;

export function encodeState(s: WallpaperState): string {
  const q = new URLSearchParams();
  q.set("pattern", s.pattern);
  q.set("palette", s.palette);
  q.set("mode", s.mode);
  if (s.palette === CUSTOM) q.set("colors", s.colors.map((c) => c.replace("#", "")).join("-"));
  q.set("dither", s.dither);
  q.set("dot", s.dot);
  for (const k of ["levels", "size", "scale", "angle", "flow", "light", "seed", "w", "h"] as const) q.set(k, String(Number(s[k].toFixed(2))));
  return HASH_PREFIX + q.toString();
}

/** Reads a hash written by encodeState. Unknown or out-of-range values fall back to `fallback`'s; null when the hash is not a maker state. */
export function decodeState(hash: string, fallback: WallpaperState = DEFAULT_STATE): WallpaperState | null {
  if (!hash.startsWith(HASH_PREFIX)) return null;
  const q = new URLSearchParams(hash.slice(HASH_PREFIX.length));
  const f = fallback;
  const colors = (q.get("colors") ?? "").split("-");
  const custom = colors.length === 4 && colors.every((c) => HEX.test(c)) ? (colors.map((c) => `#${c.toLowerCase()}`) as unknown as Colors) : null;
  let palette = q.get("palette") ?? f.palette;
  if (palette === CUSTOM ? !custom : !paletteById(palette)) palette = f.palette;
  const mode: Mode = q.get("mode") === "light" ? "light" : q.get("mode") === "dark" ? "dark" : f.mode;
  const next: WallpaperState = {
    pattern: pick(PATTERNS, q.get("pattern"), f.pattern),
    palette,
    mode,
    colors: custom ?? f.colors,
    dither: pick(DITHERS, q.get("dither"), f.dither),
    levels: num(q.get("levels"), f.levels, RANGES.levels.min, RANGES.levels.max, 1),
    dot: pick(DOTS, q.get("dot"), f.dot),
    size: num(q.get("size"), f.size, RANGES.size.min, RANGES.size.max, RANGES.size.step),
    scale: num(q.get("scale"), f.scale, RANGES.scale.min, RANGES.scale.max, RANGES.scale.step),
    angle: num(q.get("angle"), f.angle, RANGES.angle.min, RANGES.angle.max, RANGES.angle.step),
    flow: num(q.get("flow"), f.flow, RANGES.flow.min, RANGES.flow.max, RANGES.flow.step),
    light: num(q.get("light"), f.light, RANGES.light.min, RANGES.light.max, RANGES.light.step),
    seed: num(q.get("seed"), f.seed, RANGES.seed.min, RANGES.seed.max, 1),
    w: num(q.get("w"), f.w, MIN_SIDE, MAX_SIDE, 1),
    h: num(q.get("h"), f.h, MIN_SIDE, MAX_SIDE, 1),
  };
  if (next.palette !== CUSTOM) next.colors = colorsOf(next);
  return next;
}
