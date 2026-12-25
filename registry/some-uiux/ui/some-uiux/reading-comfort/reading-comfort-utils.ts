/** @registry part-of="reading-comfort" */
import type { CSSProperties } from "react";
import type { PaletteVars } from "@/lib/some-uiux/utils";

export type ReadingSpacing = "snug" | "normal" | "airy";
export type ReadingWidth = "narrow" | "normal" | "wide";
export type ReadingPaper = "page" | "white" | "cream" | "night";

export interface ReadingSettings {
  /** Text size in percent of the region's own: one of `READING_SIZES`. */
  size: number;
  spacing: ReadingSpacing;
  width: ReadingWidth;
  /** "page" leaves the page's own colours. */
  paper: ReadingPaper;
}

/* Adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab) registry/knowns/ui/knowns/blocks/account/reading-comfort/reading-comfort-utils.ts at 2c20881. */

export const READING_SIZES = [90, 100, 112, 125, 145, 170] as const;
export const READING_SPACINGS: readonly ReadingSpacing[] = ["snug", "normal", "airy"];
export const READING_WIDTHS: readonly ReadingWidth[] = ["narrow", "normal", "wide"];
export const READING_PAPERS: readonly ReadingPaper[] = ["page", "white", "cream", "night"];

export const DEFAULT_READING: ReadingSettings = { size: 100, spacing: "normal", width: "normal", paper: "page" };

const LEADING: Record<ReadingSpacing, number> = { snug: 1.45, normal: 1.65, airy: 1.95 };
const MEASURE: Record<ReadingWidth, string> = { narrow: "48ch", normal: "64ch", wide: "82ch" };

/** The papers as theme tokens, so links, rules, quotes and kit parts inside the region change with it. Text is 7:1 or more. */
export const READING_PALETTE: Record<Exclude<ReadingPaper, "page">, PaletteVars> = {
  white: { "--background": "oklch(1 0 0)", "--foreground": "oklch(0.2 0 0)", "--card": "oklch(1 0 0)", "--card-foreground": "oklch(0.2 0 0)", "--muted": "oklch(0.965 0 0)", "--muted-foreground": "oklch(0.45 0 0)", "--border": "oklch(0.9 0 0)", "--primary": "oklch(0.2 0 0)", "--primary-foreground": "oklch(0.99 0 0)", "--ring": "oklch(0.6 0 0)" },
  cream: { "--background": "oklch(0.955 0.026 85)", "--foreground": "oklch(0.29 0.03 60)", "--card": "oklch(0.97 0.02 85)", "--card-foreground": "oklch(0.29 0.03 60)", "--muted": "oklch(0.92 0.032 85)", "--muted-foreground": "oklch(0.43 0.035 65)", "--border": "oklch(0.86 0.035 80)", "--primary": "oklch(0.29 0.03 60)", "--primary-foreground": "oklch(0.97 0.02 85)", "--ring": "oklch(0.58 0.05 65)" },
  night: { "--background": "oklch(0.19 0.012 260)", "--foreground": "oklch(0.86 0.01 85)", "--card": "oklch(0.22 0.012 260)", "--card-foreground": "oklch(0.86 0.01 85)", "--muted": "oklch(0.26 0.012 260)", "--muted-foreground": "oklch(0.74 0.012 85)", "--border": "oklch(0.33 0.012 260)", "--primary": "oklch(0.86 0.01 85)", "--primary-foreground": "oklch(0.19 0.012 260)", "--ring": "oklch(0.65 0.015 85)" },
};

/** The size next to `size` in the given direction, or the same one at either end. */
export function stepSize(size: number, by: 1 | -1): number {
  const i = READING_SIZES.findIndex((s) => s === size);
  return READING_SIZES[Math.min(READING_SIZES.length - 1, Math.max(0, i + by))] ?? size;
}

export const sameReading = (a: ReadingSettings, b: ReadingSettings) => a.size === b.size && a.spacing === b.spacing && a.width === b.width && a.paper === b.paper;

/** Reads what was stored. Anything unknown, broken or from another version falls back field by field. */
export function parseReading(stored: string | null, fallback: ReadingSettings = DEFAULT_READING): ReadingSettings {
  if (!stored) return fallback;
  let raw: Partial<Record<keyof ReadingSettings, unknown>>;
  try {
    raw = JSON.parse(stored) as typeof raw;
  } catch {
    return fallback;
  }
  if (!raw || typeof raw !== "object") return fallback;
  const one = <T>(list: readonly T[], value: unknown, or: T) => (list.includes(value as T) ? (value as T) : or);
  return { size: one<number>(READING_SIZES, raw.size, fallback.size), spacing: one(READING_SPACINGS, raw.spacing, fallback.spacing), width: one(READING_WIDTHS, raw.width, fallback.width), paper: one(READING_PAPERS, raw.paper, fallback.paper) };
}

/** The settings as custom properties for one element. The page's zoom and root size are never touched. */
export function readingStyle(s: ReadingSettings): CSSProperties {
  const palette = s.paper === "page" ? {} : READING_PALETTE[s.paper];
  return { "--su-read-scale": s.size / 100, "--su-read-leading": LEADING[s.spacing], "--su-read-measure": MEASURE[s.width], ...palette, ...(s.paper !== "page" && { colorScheme: s.paper === "night" ? "dark" : "light" }) } as CSSProperties;
}
