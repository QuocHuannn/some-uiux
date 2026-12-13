/**
 * The two-tone palettes of the dither bar and line charts: every series is an ink (the lit Bayer cells) over a paper
 * (the unlit cells), with light and dark presets that match Dither pie chart, and "auto" built from the accent token.
 */

export type DitherPalette = "editorial" | "cobalt" | "auto";

/** The Bayer matrix of size n (4 or 8) as thresholds 0..1, row-major. */
function bayer(n: 4 | 8): number[] {
  let m = [[0]];
  while (m.length < n) {
    const s = m.length;
    const next: number[][] = Array.from({ length: s * 2 }, () => Array<number>(s * 2).fill(0));
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const v = (m[y]?.[x] ?? 0) * 4;
        next[y]![x] = v;
        next[y]![x + s] = v + 2;
        next[y + s]![x] = v + 3;
        next[y + s]![x + s] = v + 1;
      }
    m = next;
  }
  return m.flat().map((v) => (v + 0.5) / (n * n));
}
const BAYER = { 4: bayer(4), 8: bayer(8) } as const;

/** The threshold (0 to 1) of grid cell `c`, `r` in a Bayer matrix of size `n`. */
export const bayerN = (n: 4 | 8, c: number, r: number) => BAYER[n][(((r % n) + n) % n) * n + (((c % n) + n) % n)] ?? 0.5;

const PALETTES: Record<Exclude<DitherPalette, "auto">, { light: [string, string][]; dark: [string, string][] }> = {
  editorial: {
    light: [
      ["oklch(0.6 0.19 40)", "oklch(0.8 0.12 52)"],
      ["oklch(0.25 0.02 50)", "oklch(0.62 0.03 60)"],
      ["oklch(0.58 0.09 58)", "oklch(0.9 0.04 75)"],
      ["oklch(0.5 0.12 30)", "oklch(0.83 0.06 40)"],
      ["oklch(0.42 0.05 80)", "oklch(0.78 0.05 85)"],
      ["oklch(0.72 0.13 70)", "oklch(0.93 0.05 80)"],
    ],
    dark: [
      ["oklch(0.58 0.18 40)", "oklch(0.8 0.13 55)"],
      ["oklch(0.66 0.02 60)", "oklch(0.4 0.02 55)"],
      ["oklch(0.62 0.08 58)", "oklch(0.88 0.05 75)"],
      ["oklch(0.55 0.13 30)", "oklch(0.8 0.07 40)"],
      ["oklch(0.48 0.05 80)", "oklch(0.76 0.05 85)"],
      ["oklch(0.7 0.13 70)", "oklch(0.9 0.05 80)"],
    ],
  },
  cobalt: {
    light: [
      ["oklch(0.48 0.2 262)", "oklch(0.74 0.11 255)"],
      ["oklch(0.26 0.04 265)", "oklch(0.6 0.04 260)"],
      ["oklch(0.62 0.1 235)", "oklch(0.9 0.04 235)"],
      ["oklch(0.55 0.15 285)", "oklch(0.84 0.06 285)"],
      ["oklch(0.42 0.06 220)", "oklch(0.78 0.04 220)"],
      ["oklch(0.7 0.12 250)", "oklch(0.93 0.03 250)"],
    ],
    dark: [
      ["oklch(0.56 0.2 262)", "oklch(0.78 0.11 255)"],
      ["oklch(0.36 0.04 265)", "oklch(0.6 0.04 260)"],
      ["oklch(0.64 0.1 235)", "oklch(0.88 0.04 235)"],
      ["oklch(0.6 0.15 285)", "oklch(0.82 0.06 285)"],
      ["oklch(0.48 0.06 220)", "oklch(0.76 0.04 220)"],
      ["oklch(0.7 0.12 250)", "oklch(0.9 0.03 250)"],
    ],
  },
};
const ACC = "var(--su-accent, var(--primary, oklch(0.585 0.2 277)))";
const AUTO: [string, string][] = [
  [ACC, `color-mix(in oklab, ${ACC} 45%, var(--card, white))`],
  [`color-mix(in oklab, ${ACC} 35%, var(--foreground, black))`, `color-mix(in oklab, ${ACC} 25%, var(--muted-foreground, gray))`],
  [`color-mix(in oklab, ${ACC} 55%, var(--muted-foreground, gray))`, `color-mix(in oklab, ${ACC} 15%, var(--card, white))`],
  [`color-mix(in oklab, ${ACC} 70%, var(--foreground, black))`, `color-mix(in oklab, ${ACC} 30%, var(--card, white))`],
];

/** The registration mark colour per palette. */
export const PALETTE_MARK: Record<DitherPalette, string> = { editorial: "oklch(0.64 0.17 42)", cobalt: "oklch(0.55 0.19 262)", auto: ACC };

/** Ink and paper of series `i`: its own colour (and baseColor) when given, else the palette pair. */
export function palettePair(i: number, palette: DitherPalette, dark: boolean, color?: string, baseColor?: string): [string, string] {
  const set = palette === "auto" ? AUTO : PALETTES[palette][dark ? "dark" : "light"];
  const p = set[i % set.length] ?? AUTO[0]!;
  return [color ?? p[0], baseColor ?? (color ? `color-mix(in oklab, ${color} 40%, var(--card, white))` : p[1])];
}

/** A 4px checker of ink and paper: the legend and tooltip swatch. */
export const swatchStyle = ([ink, paper]: [string, string]) => ({ background: `repeating-conic-gradient(${ink} 0 25%, ${paper} 0 50%) 0 0 / 4px 4px`, imageRendering: "pixelated" as const });
