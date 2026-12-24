/** @registry part-of="film-gradient" */
// Adapted from knowns-dev/knowns-ui (MIT, © 2026 Knowns Lab) registry/knowns/ui/knowns/grain-gradient/grain-gradient-utils.ts @780e4e8 (v0.16.0):
// presets reduced to four light shapes coloured from theme tokens; ramps, tone and the 2D still are the kit's.

export type FilmGradientPreset = "halo" | "drape" | "veil" | "ribbon";

/** "auto" follows the page theme; "dark" and "light" keep that look on either theme. */
export type FilmGradientTone = "auto" | "dark" | "light";

export type Rgb01 = [number, number, number];

export interface FilmGradientPresetConfig {
  readonly id: FilmGradientPreset;
  /** Shape index in the fragment shader. */
  readonly mode: number;
  readonly label: string;
  /** The two colours the ramp is mixed from: the body of the light, then its lit edge. */
  readonly hues: readonly [string, string];
}

export const FILM_GRADIENT_PRESETS: readonly FilmGradientPresetConfig[] = [
  { id: "halo", mode: 0, label: "Halo", hues: ["chart-3", "chart-4"] },
  { id: "drape", mode: 1, label: "Drape", hues: ["var(--su-brand, var(--chart-1))", "chart-5"] },
  { id: "veil", mode: 2, label: "Veil", hues: ["var(--su-brand, var(--chart-1))", "chart-3"] },
  { id: "ribbon", mode: 3, label: "Ribbon", hues: ["chart-5", "chart-4"] },
];

export function filmPreset(id?: FilmGradientPreset): FilmGradientPresetConfig {
  return FILM_GRADIENT_PRESETS.find((p) => p.id === id) ?? FILM_GRADIENT_PRESETS[0]!;
}

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export const clampGrain = (v?: number) => clampNumber(v, 0, 1, 0.38);
export const clampSpeed = (v?: number) => clampNumber(v, 0, 4, 1);
export const clampWarp = (v?: number) => clampNumber(v, 0, 2.5, 1);
export const clampScale = (v?: number) => clampNumber(v, 0.4, 3, 1);
export const clampLoop = (v?: number) => clampNumber(v, 4, 120, 12);
/** Degrees to radians, wrapped to one turn. */
export const angleRadians = (v?: number) => ((((typeof v === "number" && Number.isFinite(v) ? v : 0) % 360) + 360) % 360) * (Math.PI / 180);

/** Relative luminance of a 0–1 sRGB colour (close enough to pick light or dark). */
export const luminance = (c: Rgb01) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

const mix = (a: Rgb01, b: Rgb01, t: number): Rgb01 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * The four stops the shader lights with, ground to crest. `ink` and `paper` are the theme's darkest and lightest
 * surface colours (background and foreground, whichever way round the theme has them), so every stop comes from
 * the theme: a dark ramp is the hues glowing out of ink, a light one the hues washed over paper.
 */
export function filmRamp(tone: "dark" | "light", ink: Rgb01, paper: Rgb01, a: Rgb01, b: Rgb01): Rgb01[] {
  // A hue that is (almost) the ground itself, such as a theme whose chart token equals its foreground, would draw
  // nothing: move it halfway toward the other end so the shape still reads.
  const ground = tone === "dark" ? ink : paper;
  const away = tone === "dark" ? paper : ink;
  const apart = (c: Rgb01) => (Math.max(Math.abs(c[0] - ground[0]), Math.abs(c[1] - ground[1]), Math.abs(c[2] - ground[2])) < 0.12 ? mix(c, away, 0.5) : c);
  const ha = apart(a);
  const hb = apart(b);
  if (tone === "dark") return [mix(ink, ha, 0.1), mix(ink, ha, 0.5), mix(hb, ink, 0.08), mix(hb, paper, 0.55)];
  return [mix(paper, ha, 0.06), mix(paper, ha, 0.34), mix(paper, hb, 0.72), mix(paper, hb, 0.08)];
}

/** 0 = the loop's start; the phase angle wraps every `loop` seconds, so the motion has no seam. */
export function loopPhase(time: number, loop: number): number {
  const t = ((time % loop) + loop) % loop;
  return (t / loop) * Math.PI * 2;
}

const css = (c: Rgb01, alpha = 1) => `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)} / ${alpha})`;

/** A 128 px tile of mono noise for the 2D still's grain (built once per canvas). */
export function grainTile(): HTMLCanvasElement {
  const size = 128;
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const tctx = tile.getContext("2d");
  if (!tctx) return tile;
  const img = tctx.createImageData(size, size);
  let s = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 16807) % 2147483647;
    const v = s & 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  tctx.putImageData(img, 0, 0);
  return tile;
}

/**
 * The still drawn when WebGL is not available: the ground, two soft pools of light placed per shape, and a grain
 * tile on top. It never animates.
 */
export function renderFilmGradient2D(ctx: CanvasRenderingContext2D, w: number, h: number, colors: Rgb01[], mode: number, grain: number, tile: HTMLCanvasElement | null): void {
  const [c0, c1, c2, c3] = colors as [Rgb01, Rgb01, Rgb01, Rgb01];
  const r = Math.max(w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = css(c0);
  ctx.fillRect(0, 0, w, h);
  // Pool centres per shape: halo diagonal, drape across the top, veil falling right, ribbon low across.
  const spots = [
    [0.3, 0.62, 0.72, 0.36],
    [0.5, 0.28, 0.5, 0.7],
    [0.24, 0.3, 0.74, 0.66],
    [0.36, 0.7, 0.68, 0.58],
  ][mode] ?? [0.3, 0.62, 0.72, 0.36];
  const pool = (x: number, y: number, inner: Rgb01, outer: Rgb01, rad: number) => {
    const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * rad);
    g.addColorStop(0, css(inner));
    g.addColorStop(0.45, css(outer, 0.55));
    g.addColorStop(1, css(outer, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  pool(spots[0]!, spots[1]!, c1, c1, 0.7);
  pool(spots[2]!, spots[3]!, c3, c2, 0.5);
  if (tile && grain > 0.02) {
    const pat = ctx.createPattern(tile, "repeat");
    if (pat) {
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = Math.min(0.5, grain * 0.4);
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
  }
}
