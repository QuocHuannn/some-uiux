/**
 * Theme presets adapted from jnsahaj/tweakcn (Apache-2.0, © Sahaj Jain) utils/theme-presets.ts @a3b47b3. Modified by some-uiux:
 * a curated set of 14 of its 42 presets, brand-named ones left out, three renamed (noted inline), only the
 * colour tokens kept (no fonts or shadows), radius in rem, and text colours nudged where a pair fell under WCAG AA 4.5:1
 * (primary, sidebar-primary and muted, secondary and accent foregrounds, destructive as text). "Neutral" is the kit's own theme.
 * The last seven (Frosted Glass to Risograph) are adapted from joeseesun/qiaomu-ui-learn-agy (MIT), see their own note below.
 *
 * `su-brand` is the kit's own token: the colour of the glow items (Hero Aurora, Aurora Text, the shader and pattern
 * backgrounds), which fall back to chart-1. Only the three presets whose chart-1 is another hue than the brand set it.
 *
 * Pure data and helpers, no React: build the CSS variables for a scope, the CSS to paste into globals.css, and snap a radius.
 */

/** shadcn colour tokens without the leading "--" (background, primary, sidebar-border, chart-1…), and the kit's su-brand where it is set. */
export type ThemeTokens = Record<string, string>;

export interface ThemePreset {
  id: string;
  name: string;
  /** The radius the preset was designed with, in rem. */
  radius: number;
  light: ThemeTokens;
  dark: ThemeTokens;
}

export type ThemeMode = "light" | "dark";

export interface ThemeSettings {
  /** A preset id. */
  preset: string;
  mode: ThemeMode;
  /** --radius in rem. */
  radius: number;
  /** Root font size as a factor of 16px (Tailwind's rem units follow it). */
  scale: number;
}

/** The radius steps the customizer offers, in rem. M is the kit's own 0.625rem. */
export const THEME_RADII = [
  { value: 0, label: "None" },
  { value: 0.375, label: "S" },
  { value: 0.625, label: "M" },
  { value: 0.875, label: "L" },
  { value: 1.25, label: "XL" },
] as const;

/** The font scales the customizer offers: 15, 16 and 17px roots. */
export const THEME_SCALES = [
  { value: 0.9375, label: "Compact" },
  { value: 1, label: "Default" },
  { value: 1.0625, label: "Large" },
] as const;

export const DEFAULT_THEME_SETTINGS: ThemeSettings = { preset: "neutral", mode: "light", radius: 0.625, scale: 1 };

/** The preset with this id, or the first one. */
export function findPreset(presets: readonly ThemePreset[], id: string): ThemePreset {
  return presets.find((p) => p.id === id) ?? presets[0];
}

/** A radius snapped to the nearest step, so a preset's own radius lands on a control the user can see. */
export function nearestRadius(radius: number, steps: readonly number[] = THEME_RADII.map((r) => r.value)): number {
  return steps.reduce((best, s) => (Math.abs(s - radius) < Math.abs(best - radius) ? s : best), steps[0]);
}

/** "0.5rem", "0rem": a rem number as CSS. */
export function remText(rem: number): string {
  return `${+rem.toFixed(4)}rem`;
}

/**
 * The CSS custom properties for one mode, ready for a style attribute: { "--background": "…", "--radius": "0.5rem", … }.
 * `--su-brand` is reset when the preset has none, so an outer or earlier theme's brand never shows through.
 */
export function themeVars(preset: ThemePreset, mode: ThemeMode, radius = preset.radius): Record<`--${string}`, string> {
  const vars: Record<`--${string}`, string> = { "--radius": remText(radius), "--su-brand": "initial" };
  for (const [name, value] of Object.entries(mode === "dark" ? preset.dark : preset.light)) vars[`--${name}`] = value;
  return vars;
}

/** The CSS to paste into globals.css: :root for light, .dark for dark, and the root font size when it is not 16px. */
export function themeCss(preset: ThemePreset, settings: Pick<ThemeSettings, "radius" | "scale">): string {
  const block = (tokens: ThemeTokens) =>
    Object.entries(tokens)
      .map(([name, value]) => `  --${name}: ${value};`)
      .join("\n");
  const css = `:root {\n  --radius: ${remText(settings.radius)};\n${block(preset.light)}\n}\n\n.dark {\n${block(preset.dark)}\n}\n`;
  return settings.scale === 1 ? css : `${css}\nhtml {\n  font-size: ${+(16 * settings.scale).toFixed(2)}px;\n}\n`;
}

/** Writes a theme onto any element (document.documentElement for the whole app): the variables, the .dark class and color-scheme. */
export function applyTheme(el: HTMLElement, preset: ThemePreset, settings: ThemeSettings): void {
  for (const [name, value] of Object.entries(themeVars(preset, settings.mode, settings.radius))) el.style.setProperty(name, value);
  el.classList.toggle("dark", settings.mode === "dark");
  el.style.colorScheme = settings.mode;
  el.style.fontSize = settings.scale === 1 ? "" : `${+(16 * settings.scale).toFixed(2)}px`;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "neutral",
    name: "Neutral",
    radius: 0.625,
    light: { "background": "oklch(1 0 0)", "foreground": "oklch(0.145 0 0)", "card": "oklch(1 0 0)", "card-foreground": "oklch(0.145 0 0)", "popover": "oklch(1 0 0)", "popover-foreground": "oklch(0.145 0 0)", "primary": "oklch(0.205 0 0)", "primary-foreground": "oklch(0.985 0 0)", "secondary": "oklch(0.97 0 0)", "secondary-foreground": "oklch(0.205 0 0)", "muted": "oklch(0.97 0 0)", "muted-foreground": "oklch(0.52 0 0)", "accent": "oklch(0.97 0 0)", "accent-foreground": "oklch(0.205 0 0)", "destructive": "oklch(0.577 0.245 27.325)", "border": "oklch(0.922 0 0)", "input": "oklch(0.922 0 0)", "ring": "oklch(0.708 0 0)", "chart-1": "oklch(0.585 0.2 277)", "chart-2": "oklch(0.62 0 0)", "chart-3": "oklch(0.66 0.14 160)", "chart-4": "oklch(0.74 0.15 75)", "chart-5": "oklch(0.62 0.19 20)", "sidebar": "oklch(0.985 0 0)", "sidebar-foreground": "oklch(0.145 0 0)", "sidebar-primary": "oklch(0.205 0 0)", "sidebar-primary-foreground": "oklch(0.985 0 0)", "sidebar-accent": "oklch(0.97 0 0)", "sidebar-accent-foreground": "oklch(0.205 0 0)", "sidebar-border": "oklch(0.922 0 0)", "sidebar-ring": "oklch(0.708 0 0)" },
    dark: { "background": "oklch(0.145 0 0)", "foreground": "oklch(0.985 0 0)", "card": "oklch(0.187 0 0)", "card-foreground": "oklch(0.985 0 0)", "popover": "oklch(0.187 0 0)", "popover-foreground": "oklch(0.985 0 0)", "primary": "oklch(0.922 0 0)", "primary-foreground": "oklch(0.205 0 0)", "secondary": "oklch(0.269 0 0)", "secondary-foreground": "oklch(0.985 0 0)", "muted": "oklch(0.269 0 0)", "muted-foreground": "oklch(0.708 0 0)", "accent": "oklch(0.269 0 0)", "accent-foreground": "oklch(0.985 0 0)", "destructive": "oklch(0.704 0.191 22.216)", "border": "oklch(1 0 0 / 10%)", "input": "oklch(1 0 0 / 15%)", "ring": "oklch(0.556 0 0)", "chart-1": "oklch(0.585 0.2 277)", "chart-2": "oklch(0.62 0 0)", "chart-3": "oklch(0.66 0.14 160)", "chart-4": "oklch(0.74 0.15 75)", "chart-5": "oklch(0.62 0.19 20)", "sidebar": "oklch(0.205 0 0)", "sidebar-foreground": "oklch(0.985 0 0)", "sidebar-primary": "oklch(0.488 0.243 264.376)", "sidebar-primary-foreground": "oklch(0.985 0 0)", "sidebar-accent": "oklch(0.269 0 0)", "sidebar-accent-foreground": "oklch(0.985 0 0)", "sidebar-border": "oklch(1 0 0 / 10%)", "sidebar-ring": "oklch(0.556 0 0)" },
  },
  {
    id: "blue-minimal",
    name: "Blue Minimal", // tweakcn "modern-minimal"
    radius: 0.375,
    light: { "background": "#ffffff", "foreground": "#333333", "card": "#ffffff", "card-foreground": "#333333", "popover": "#ffffff", "popover-foreground": "#333333", "primary": "#186df6", "primary-foreground": "#ffffff", "secondary": "#f3f4f6", "secondary-foreground": "#4b5563", "muted": "#f9fafb", "muted-foreground": "#6b7280", "accent": "#e0f2fe", "accent-foreground": "#1e3a8a", "destructive": "#e71010", "border": "#e5e7eb", "input": "#e5e7eb", "ring": "#3b82f6", "chart-1": "#3b82f6", "chart-2": "#2563eb", "chart-3": "#1d4ed8", "chart-4": "#1e40af", "chart-5": "#1e3a8a", "sidebar": "#f9fafb", "sidebar-foreground": "#333333", "sidebar-primary": "#186df6", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#e0f2fe", "sidebar-accent-foreground": "#1e3a8a", "sidebar-border": "#e5e7eb", "sidebar-ring": "#3b82f6" },
    dark: { "background": "#171717", "foreground": "#e5e5e5", "card": "#262626", "card-foreground": "#e5e5e5", "popover": "#262626", "popover-foreground": "#e5e5e5", "primary": "#186df6", "primary-foreground": "#ffffff", "secondary": "#262626", "secondary-foreground": "#e5e5e5", "muted": "#1f1f1f", "muted-foreground": "#a3a3a3", "accent": "#1e3a8a", "accent-foreground": "#bfdbfe", "destructive": "#ef5d5d", "border": "#404040", "input": "#404040", "ring": "#3b82f6", "chart-1": "#60a5fa", "chart-2": "#3b82f6", "chart-3": "#2563eb", "chart-4": "#1d4ed8", "chart-5": "#1e40af", "sidebar": "#171717", "sidebar-foreground": "#e5e5e5", "sidebar-primary": "#186df6", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#1e3a8a", "sidebar-accent-foreground": "#bfdbfe", "sidebar-border": "#404040", "sidebar-ring": "#3b82f6" },
  },
  {
    id: "violet-bloom",
    name: "Violet Bloom",
    radius: 1.4,
    light: { "background": "#fdfdfd", "foreground": "#000000", "card": "#fdfdfd", "card-foreground": "#000000", "popover": "#fcfcfc", "popover-foreground": "#000000", "primary": "#7033ff", "primary-foreground": "#ffffff", "secondary": "#edf0f4", "secondary-foreground": "#080808", "muted": "#f5f5f5", "muted-foreground": "#525252", "accent": "#e2ebff", "accent-foreground": "#1b63cf", "destructive": "#dd2b2f", "border": "#e7e7ee", "input": "#ebebeb", "ring": "#000000", "su-brand": "#7033ff", "chart-1": "#4ac885", "chart-2": "#7033ff", "chart-3": "#fd822b", "chart-4": "#3276e4", "chart-5": "#747474", "sidebar": "#f5f8fb", "sidebar-foreground": "#000000", "sidebar-primary": "#000000", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#ebebeb", "sidebar-accent-foreground": "#000000", "sidebar-border": "#ebebeb", "sidebar-ring": "#000000" },
    dark: { "background": "#1a1b1e", "foreground": "#f0f0f0", "card": "#222327", "card-foreground": "#f0f0f0", "popover": "#222327", "popover-foreground": "#f0f0f0", "primary": "#804dff", "primary-foreground": "#ffffff", "secondary": "#2a2c33", "secondary-foreground": "#f0f0f0", "muted": "#2a2c33", "muted-foreground": "#a0a0a0", "accent": "#1e293b", "accent-foreground": "#79c0ff", "destructive": "#f87171", "border": "#33353a", "input": "#33353a", "ring": "#8c5cff", "su-brand": "#804dff", "chart-1": "#4ade80", "chart-2": "#8c5cff", "chart-3": "#fca5a5", "chart-4": "#5993f4", "chart-5": "#a0a0a0", "sidebar": "#161618", "sidebar-foreground": "#f0f0f0", "sidebar-primary": "#804dff", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#2a2c33", "sidebar-accent-foreground": "#a77fff", "sidebar-border": "#33353a", "sidebar-ring": "#8c5cff" },
  },
  {
    id: "amber-minimal",
    name: "Amber Minimal",
    radius: 0.375,
    light: { "background": "#ffffff", "foreground": "#262626", "card": "#ffffff", "card-foreground": "#262626", "popover": "#ffffff", "popover-foreground": "#262626", "primary": "#f59e0b", "primary-foreground": "#000000", "secondary": "#f3f4f6", "secondary-foreground": "#4b5563", "muted": "#f9fafb", "muted-foreground": "#6b7280", "accent": "#fffbeb", "accent-foreground": "#92400e", "destructive": "#e71010", "border": "#e5e7eb", "input": "#e5e7eb", "ring": "#f59e0b", "chart-1": "#f59e0b", "chart-2": "#d97706", "chart-3": "#b45309", "chart-4": "#92400e", "chart-5": "#78350f", "sidebar": "#f9fafb", "sidebar-foreground": "#262626", "sidebar-primary": "#f59e0b", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#fffbeb", "sidebar-accent-foreground": "#92400e", "sidebar-border": "#e5e7eb", "sidebar-ring": "#f59e0b" },
    dark: { "background": "#171717", "foreground": "#e5e5e5", "card": "#262626", "card-foreground": "#e5e5e5", "popover": "#262626", "popover-foreground": "#e5e5e5", "primary": "#f59e0b", "primary-foreground": "#000000", "secondary": "#262626", "secondary-foreground": "#e5e5e5", "muted": "#1f1f1f", "muted-foreground": "#a3a3a3", "accent": "#92400e", "accent-foreground": "#fde68a", "destructive": "#ef5d5d", "border": "#404040", "input": "#404040", "ring": "#f59e0b", "chart-1": "#fbbf24", "chart-2": "#d97706", "chart-3": "#92400e", "chart-4": "#b45309", "chart-5": "#92400e", "sidebar": "#0f0f0f", "sidebar-foreground": "#e5e5e5", "sidebar-primary": "#f59e0b", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#92400e", "sidebar-accent-foreground": "#fde68a", "sidebar-border": "#404040", "sidebar-ring": "#f59e0b" },
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    radius: 0.5,
    light: { "background": "#f0f8ff", "foreground": "#374151", "card": "#ffffff", "card-foreground": "#374151", "popover": "#ffffff", "popover-foreground": "#374151", "primary": "#22c55e", "primary-foreground": "#111111", "secondary": "#e0f2fe", "secondary-foreground": "#4b5563", "muted": "#f3f4f6", "muted-foreground": "#676e7a", "accent": "#d1fae5", "accent-foreground": "#374151", "destructive": "#dd1010", "border": "#e5e7eb", "input": "#e5e7eb", "ring": "#22c55e", "chart-1": "#22c55e", "chart-2": "#10b981", "chart-3": "#059669", "chart-4": "#047857", "chart-5": "#065f46", "sidebar": "#e0f2fe", "sidebar-foreground": "#374151", "sidebar-primary": "#22c55e", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#d1fae5", "sidebar-accent-foreground": "#374151", "sidebar-border": "#e5e7eb", "sidebar-ring": "#22c55e" },
    dark: { "background": "#0f172a", "foreground": "#d1d5db", "card": "#1e293b", "card-foreground": "#d1d5db", "popover": "#1e293b", "popover-foreground": "#d1d5db", "primary": "#34d399", "primary-foreground": "#0f172a", "secondary": "#2d3748", "secondary-foreground": "#a1a1aa", "muted": "#19212e", "muted-foreground": "#8b929c", "accent": "#374151", "accent-foreground": "#adadb2", "destructive": "#ef6767", "border": "#4b5563", "input": "#4b5563", "ring": "#34d399", "chart-1": "#34d399", "chart-2": "#2dd4bf", "chart-3": "#22c55e", "chart-4": "#10b981", "chart-5": "#059669", "sidebar": "#1e293b", "sidebar-foreground": "#d1d5db", "sidebar-primary": "#34d399", "sidebar-primary-foreground": "#0f172a", "sidebar-accent": "#374151", "sidebar-accent-foreground": "#adadb2", "sidebar-border": "#4b5563", "sidebar-ring": "#34d399" },
  },
  {
    id: "sage-garden",
    name: "Sage Garden",
    radius: 0.35,
    light: { "background": "#f8f7f4", "foreground": "#1a1f2e", "card": "#ffffff", "card-foreground": "#1a1f2e", "popover": "#ffffff", "popover-foreground": "#1a1f2e", "primary": "#67776d", "primary-foreground": "#ffffff", "secondary": "#ced4bf", "secondary-foreground": "#1a1f2e", "muted": "#e8e6e1", "muted-foreground": "#5f646e", "accent": "#bfc9bb", "accent-foreground": "#1a1f2e", "destructive": "#c73e3a", "border": "#e8e6e1", "input": "#ffffff", "ring": "#7c9082", "chart-1": "#7c9082", "chart-2": "#a0aa88", "chart-3": "#8b9d83", "chart-4": "#6b7280", "chart-5": "#e8e6e1", "sidebar": "#fafaf8", "sidebar-foreground": "#1a1f2e", "sidebar-primary": "#67776d", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#e8e6e1", "sidebar-accent-foreground": "#1a1f2e", "sidebar-border": "#e8e6e1", "sidebar-ring": "#7c9082" },
    dark: { "background": "#0a0a0a", "foreground": "#f5f5f5", "card": "#121212", "card-foreground": "#f5f5f5", "popover": "#121212", "popover-foreground": "#f5f5f5", "primary": "#7c9082", "primary-foreground": "#000000", "secondary": "#1a1a1a", "secondary-foreground": "#f5f5f5", "muted": "#1a1a1a", "muted-foreground": "#a0a0a0", "accent": "#36443a", "accent-foreground": "#f5f5f5", "destructive": "#ef4444", "border": "#2a2a2a", "input": "#121212", "ring": "#7c9082", "chart-1": "#7c9082", "chart-2": "#a0aa88", "chart-3": "#8b9d83", "chart-4": "#6b7280", "chart-5": "#5a6b5e", "sidebar": "#0f0f0f", "sidebar-foreground": "#f5f5f5", "sidebar-primary": "#67776d", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#1a1a1a", "sidebar-accent-foreground": "#f5f5f5", "sidebar-border": "#2a2a2a", "sidebar-ring": "#7c9082" },
  },
  {
    id: "cocoa",
    name: "Cocoa", // tweakcn "mocha-mousse"
    radius: 0.5,
    light: { "background": "#f1f0e5", "foreground": "#56453f", "card": "#f1f0e5", "card-foreground": "#56453f", "popover": "#ffffff", "popover-foreground": "#56453f", "primary": "#966b58", "primary-foreground": "#ffffff", "secondary": "#baab92", "secondary-foreground": "#3f3f3f", "muted": "#e4c7b8", "muted-foreground": "#694f44", "accent": "#e4c7b8", "accent-foreground": "#56453f", "destructive": "#1f1a17", "border": "#baab92", "input": "#baab92", "ring": "#a37764", "chart-1": "#a37764", "chart-2": "#8a655a", "chart-3": "#c39e88", "chart-4": "#baab92", "chart-5": "#a28777", "sidebar": "#ebd6cb", "sidebar-foreground": "#56453f", "sidebar-primary": "#966b58", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#c39e88", "sidebar-accent-foreground": "#393939", "sidebar-border": "#a28777", "sidebar-ring": "#a37764" },
    dark: { "background": "#2d2521", "foreground": "#f1f0e5", "card": "#3c332e", "card-foreground": "#f1f0e5", "popover": "#3c332e", "popover-foreground": "#f1f0e5", "primary": "#c39e88", "primary-foreground": "#2d2521", "secondary": "#8a655a", "secondary-foreground": "#f5f4eb", "muted": "#56453f", "muted-foreground": "#cdb6a7", "accent": "#baab92", "accent-foreground": "#2d2521", "destructive": "#e98383", "border": "#56453f", "input": "#56453f", "ring": "#c39e88", "chart-1": "#c39e88", "chart-2": "#baab92", "chart-3": "#a37764", "chart-4": "#8a655a", "chart-5": "#a28777", "sidebar": "#1f1a17", "sidebar-foreground": "#f1f0e5", "sidebar-primary": "#c39e88", "sidebar-primary-foreground": "#1f1a17", "sidebar-accent": "#baab92", "sidebar-accent-foreground": "#1f1a17", "sidebar-border": "#56453f", "sidebar-ring": "#c39e88" },
  },
  {
    id: "moss-grove",
    name: "Moss Grove", // tweakcn "kodama-grove"
    radius: 0.425,
    light: { "background": "#e4d7b0", "foreground": "#5c4b3e", "card": "#e7dbbf", "card-foreground": "#5c4b3e", "popover": "#f3ead2", "popover-foreground": "#5c4b3e", "primary": "#697937", "primary-foreground": "#fdfbf6", "secondary": "#decea0", "secondary-foreground": "#5c4b3e", "muted": "#decea0", "muted-foreground": "#5e5550", "accent": "#dbc894", "accent-foreground": "#5c4b3e", "destructive": "#9e3a2d", "border": "#b19681", "input": "#dbc894", "ring": "#9db18c", "chart-1": "#9db18c", "chart-2": "#8a9f7b", "chart-3": "#bac9b4", "chart-4": "#71856a", "chart-5": "#5e6e58", "sidebar": "#e2d1a2", "sidebar-foreground": "#5c4b3e", "sidebar-primary": "#9db18c", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#eae5d9", "sidebar-accent-foreground": "#5c4b3e", "sidebar-border": "#e5e0d4", "sidebar-ring": "#9db18c" },
    dark: { "background": "#3a3529", "foreground": "#ede4d4", "card": "#413c33", "card-foreground": "#ede4d4", "popover": "#413c33", "popover-foreground": "#ede4d4", "primary": "#8a9f7b", "primary-foreground": "#2a2521", "secondary": "#5a5345", "secondary-foreground": "#ede4d4", "muted": "#4a4439", "muted-foreground": "#b8b5ae", "accent": "#a18f5c", "accent-foreground": "#2a2521", "destructive": "#cf9d94", "border": "#5a5345", "input": "#5a5345", "ring": "#8a9f7b", "chart-1": "#8a9f7b", "chart-2": "#9db18c", "chart-3": "#71856a", "chart-4": "#a18f5c", "chart-5": "#5e6e58", "sidebar": "#3a3529", "sidebar-foreground": "#ede4d4", "sidebar-primary": "#8a9f7b", "sidebar-primary-foreground": "#2a2521", "sidebar-accent": "#a18f5c", "sidebar-accent-foreground": "#2a2521", "sidebar-border": "#5a5345", "sidebar-ring": "#8a9f7b" },
  },
  {
    id: "graphite",
    name: "Graphite",
    radius: 0.35,
    light: { "background": "#f0f0f0", "foreground": "#333333", "card": "#f5f5f5", "card-foreground": "#333333", "popover": "#f5f5f5", "popover-foreground": "#333333", "primary": "#606060", "primary-foreground": "#ffffff", "secondary": "#e0e0e0", "secondary-foreground": "#333333", "muted": "#d9d9d9", "muted-foreground": "#5d5d5d", "accent": "#c0c0c0", "accent-foreground": "#333333", "destructive": "#c83232", "border": "#d0d0d0", "input": "#e0e0e0", "ring": "#606060", "chart-1": "#606060", "chart-2": "#476666", "chart-3": "#909090", "chart-4": "#a8a8a8", "chart-5": "#c0c0c0", "sidebar": "#eaeaea", "sidebar-foreground": "#333333", "sidebar-primary": "#606060", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#c0c0c0", "sidebar-accent-foreground": "#333333", "sidebar-border": "#d0d0d0", "sidebar-ring": "#606060" },
    dark: { "background": "#1a1a1a", "foreground": "#d9d9d9", "card": "#202020", "card-foreground": "#d9d9d9", "popover": "#202020", "popover-foreground": "#d9d9d9", "primary": "#a0a0a0", "primary-foreground": "#1a1a1a", "secondary": "#303030", "secondary-foreground": "#d9d9d9", "muted": "#2a2a2a", "muted-foreground": "#929292", "accent": "#404040", "accent-foreground": "#d9d9d9", "destructive": "#e06666", "border": "#353535", "input": "#303030", "ring": "#a0a0a0", "chart-1": "#a0a0a0", "chart-2": "#7e9ca0", "chart-3": "#707070", "chart-4": "#585858", "chart-5": "#404040", "sidebar": "#1f1f1f", "sidebar-foreground": "#d9d9d9", "sidebar-primary": "#a0a0a0", "sidebar-primary-foreground": "#1a1a1a", "sidebar-accent": "#404040", "sidebar-accent-foreground": "#d9d9d9", "sidebar-border": "#353535", "sidebar-ring": "#a0a0a0" },
  },
  {
    id: "solar-dusk",
    name: "Solar Dusk",
    radius: 0.3,
    light: { "background": "#fdfbf7", "foreground": "#4a3b33", "card": "#f8f4ee", "card-foreground": "#4a3b33", "popover": "#f8f4ee", "popover-foreground": "#4a3b33", "primary": "#b45309", "primary-foreground": "#ffffff", "secondary": "#e4c090", "secondary-foreground": "#54504c", "muted": "#f1e9da", "muted-foreground": "#6c6664", "accent": "#f2daba", "accent-foreground": "#57534e", "destructive": "#991b1b", "border": "#e4d9bc", "input": "#e4d9bc", "ring": "#b45309", "chart-1": "#b45309", "chart-2": "#78716c", "chart-3": "#a16207", "chart-4": "#78716c", "chart-5": "#ca8a04", "sidebar": "#f1e9da", "sidebar-foreground": "#4a3b33", "sidebar-primary": "#b45309", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#a16207", "sidebar-accent-foreground": "#ffffff", "sidebar-border": "#e4d9bc", "sidebar-ring": "#b45309" },
    dark: { "background": "#1c1917", "foreground": "#f5f5f4", "card": "#292524", "card-foreground": "#f5f5f4", "popover": "#292524", "popover-foreground": "#f5f5f4", "primary": "#f97316", "primary-foreground": "#111111", "secondary": "#57534e", "secondary-foreground": "#e7e5e4", "muted": "#201d1a", "muted-foreground": "#a8a29e", "accent": "#1e4252", "accent-foreground": "#e7e5e4", "destructive": "#eb6363", "border": "#44403c", "input": "#44403c", "ring": "#f97316", "chart-1": "#f97316", "chart-2": "#0ea5e9", "chart-3": "#eab308", "chart-4": "#a8a29e", "chart-5": "#78716c", "sidebar": "#292524", "sidebar-foreground": "#f5f5f4", "sidebar-primary": "#f97316", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#0ea5e9", "sidebar-accent-foreground": "#0c2a4d", "sidebar-border": "#44403c", "sidebar-ring": "#f97316" },
  },
  {
    id: "quantum-rose",
    name: "Quantum Rose",
    radius: 0.5,
    light: { "background": "#fff0f8", "foreground": "#91185c", "card": "#fff7fc", "card-foreground": "#91185c", "popover": "#fff7fc", "popover-foreground": "#91185c", "primary": "#e10677", "primary-foreground": "#ffffff", "secondary": "#ffd6ff", "secondary-foreground": "#91185c", "muted": "#ffe3f2", "muted-foreground": "#b23c77", "accent": "#ffc1e3", "accent-foreground": "#91185c", "destructive": "#cb2f61", "border": "#ffc7e6", "input": "#ffd6ff", "ring": "#e6067a", "chart-1": "#e6067a", "chart-2": "#c44b97", "chart-3": "#9969b6", "chart-4": "#7371bf", "chart-5": "#5e84ff", "sidebar": "#ffedf6", "sidebar-foreground": "#91185c", "sidebar-primary": "#e10677", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#ffc1e3", "sidebar-accent-foreground": "#91185c", "sidebar-border": "#ffddf0", "sidebar-ring": "#e6067a" },
    dark: { "background": "#1a0922", "foreground": "#ffb3ff", "card": "#2a1435", "card-foreground": "#ffb3ff", "popover": "#2a1435", "popover-foreground": "#ffb3ff", "primary": "#ff6bef", "primary-foreground": "#180518", "secondary": "#46204f", "secondary-foreground": "#ffb3ff", "muted": "#331941", "muted-foreground": "#d67ad6", "accent": "#5a1f5d", "accent-foreground": "#ffb3ff", "destructive": "#ff2876", "border": "#4a1b5f", "input": "#46204f", "ring": "#ff6bef", "chart-1": "#ff6bef", "chart-2": "#c359e3", "chart-3": "#9161ff", "chart-4": "#6f73e2", "chart-5": "#547aff", "sidebar": "#1c0d25", "sidebar-foreground": "#ffb3ff", "sidebar-primary": "#ff6bef", "sidebar-primary-foreground": "#180518", "sidebar-accent": "#5a1f5d", "sidebar-accent-foreground": "#ffb3ff", "sidebar-border": "#4a1b5f", "sidebar-ring": "#ff6bef" },
  },
  {
    id: "neo-brutalism",
    name: "Neo Brutalism",
    radius: 0,
    light: { "background": "#ffffff", "foreground": "#000000", "card": "#ffffff", "card-foreground": "#000000", "popover": "#ffffff", "popover-foreground": "#000000", "primary": "#ff3333", "primary-foreground": "#111111", "secondary": "#ffff00", "secondary-foreground": "#000000", "muted": "#f0f0f0", "muted-foreground": "#333333", "accent": "#0066ff", "accent-foreground": "#ffffff", "destructive": "#000000", "border": "#000000", "input": "#000000", "ring": "#ff3333", "chart-1": "#ff3333", "chart-2": "#ffff00", "chart-3": "#0066ff", "chart-4": "#00cc00", "chart-5": "#cc00cc", "sidebar": "#f0f0f0", "sidebar-foreground": "#000000", "sidebar-primary": "#ff3333", "sidebar-primary-foreground": "#111111", "sidebar-accent": "#0066ff", "sidebar-accent-foreground": "#ffffff", "sidebar-border": "#000000", "sidebar-ring": "#ff3333" },
    dark: { "background": "#000000", "foreground": "#ffffff", "card": "#333333", "card-foreground": "#ffffff", "popover": "#333333", "popover-foreground": "#ffffff", "primary": "#ff6666", "primary-foreground": "#000000", "secondary": "#ffff33", "secondary-foreground": "#000000", "muted": "#1a1a1a", "muted-foreground": "#cccccc", "accent": "#3399ff", "accent-foreground": "#000000", "destructive": "#ffffff", "border": "#ffffff", "input": "#ffffff", "ring": "#ff6666", "chart-1": "#ff6666", "chart-2": "#ffff33", "chart-3": "#3399ff", "chart-4": "#33cc33", "chart-5": "#cc33cc", "sidebar": "#000000", "sidebar-foreground": "#ffffff", "sidebar-primary": "#ff6666", "sidebar-primary-foreground": "#000000", "sidebar-accent": "#3399ff", "sidebar-accent-foreground": "#000000", "sidebar-border": "#ffffff", "sidebar-ring": "#ff6666" },
  },
  {
    id: "cosmic-night",
    name: "Cosmic Night",
    radius: 0.5,
    light: { "background": "#f5f5ff", "foreground": "#2a2a4a", "card": "#ffffff", "card-foreground": "#2a2a4a", "popover": "#ffffff", "popover-foreground": "#2a2a4a", "primary": "#6e56cf", "primary-foreground": "#ffffff", "secondary": "#e4dfff", "secondary-foreground": "#4a4080", "muted": "#f0f0fa", "muted-foreground": "#6a6a87", "accent": "#d8e6ff", "accent-foreground": "#2a2a4a", "destructive": "#e00027", "border": "#e0e0f0", "input": "#e0e0f0", "ring": "#6e56cf", "chart-1": "#6e56cf", "chart-2": "#9e8cfc", "chart-3": "#5d5fef", "chart-4": "#7c75fa", "chart-5": "#4740b3", "sidebar": "#f0f0fa", "sidebar-foreground": "#2a2a4a", "sidebar-primary": "#6e56cf", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#d8e6ff", "sidebar-accent-foreground": "#2a2a4a", "sidebar-border": "#e0e0f0", "sidebar-ring": "#6e56cf" },
    dark: { "background": "#0f0f1a", "foreground": "#e2e2f5", "card": "#1a1a2e", "card-foreground": "#e2e2f5", "popover": "#1a1a2e", "popover-foreground": "#e2e2f5", "primary": "#a48fff", "primary-foreground": "#0f0f1a", "secondary": "#2d2b55", "secondary-foreground": "#c4c2ff", "muted": "#222244", "muted-foreground": "#a0a0c0", "accent": "#303060", "accent-foreground": "#e2e2f5", "destructive": "#ff5470", "border": "#303052", "input": "#303052", "ring": "#a48fff", "chart-1": "#a48fff", "chart-2": "#7986cb", "chart-3": "#64b5f6", "chart-4": "#4db6ac", "chart-5": "#ff79c6", "sidebar": "#1a1a2e", "sidebar-foreground": "#e2e2f5", "sidebar-primary": "#a48fff", "sidebar-primary-foreground": "#0f0f1a", "sidebar-accent": "#303060", "sidebar-accent-foreground": "#e2e2f5", "sidebar-border": "#303052", "sidebar-ring": "#a48fff" },
  },
  {
    id: "vintage-paper",
    name: "Vintage Paper",
    radius: 0.25,
    light: { "background": "#f5f1e6", "foreground": "#4a3f35", "card": "#fffcf5", "card-foreground": "#4a3f35", "popover": "#fffcf5", "popover-foreground": "#4a3f35", "primary": "#946b46", "primary-foreground": "#ffffff", "secondary": "#e2d8c3", "secondary-foreground": "#5c4d3f", "muted": "#ece5d8", "muted-foreground": "#746250", "accent": "#d4c8aa", "accent-foreground": "#4a3f35", "destructive": "#b54a35", "border": "#dbd0ba", "input": "#dbd0ba", "ring": "#a67c52", "chart-1": "#a67c52", "chart-2": "#8d6e4c", "chart-3": "#735a3a", "chart-4": "#b3906f", "chart-5": "#c0a080", "sidebar": "#ece5d8", "sidebar-foreground": "#4a3f35", "sidebar-primary": "#946b46", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#d4c8aa", "sidebar-accent-foreground": "#4a3f35", "sidebar-border": "#dbd0ba", "sidebar-ring": "#a67c52" },
    dark: { "background": "#2d2621", "foreground": "#ece5d8", "card": "#3a322c", "card-foreground": "#ece5d8", "popover": "#3a322c", "popover-foreground": "#ece5d8", "primary": "#c0a080", "primary-foreground": "#2d2621", "secondary": "#4a4039", "secondary-foreground": "#ece5d8", "muted": "#312b26", "muted-foreground": "#c5bcac", "accent": "#59493e", "accent-foreground": "#ece5d8", "destructive": "#d78a7c", "border": "#4a4039", "input": "#4a4039", "ring": "#c0a080", "chart-1": "#c0a080", "chart-2": "#b3906f", "chart-3": "#a67c52", "chart-4": "#8d6e4c", "chart-5": "#735a3a", "sidebar": "#2d2621", "sidebar-foreground": "#ece5d8", "sidebar-primary": "#c0a080", "sidebar-primary-foreground": "#2d2621", "sidebar-accent": "#59493e", "sidebar-accent-foreground": "#ece5d8", "sidebar-border": "#4a4039", "sidebar-ring": "#c0a080" },
  },
  {
    id: "tangerine",
    name: "Tangerine",
    radius: 0.75,
    light: { "background": "#e8ebed", "foreground": "#333333", "card": "#ffffff", "card-foreground": "#333333", "popover": "#ffffff", "popover-foreground": "#333333", "primary": "#cf4621", "primary-foreground": "#ffffff", "secondary": "#f3f4f6", "secondary-foreground": "#4b5563", "muted": "#f9fafb", "muted-foreground": "#636974", "accent": "#d6e4f0", "accent-foreground": "#1e3a8a", "destructive": "#ce1010", "border": "#dcdfe2", "input": "#f4f5f7", "ring": "#e05d38", "su-brand": "#cf4621", "chart-1": "#86a7c8", "chart-2": "#eea591", "chart-3": "#5a7ca6", "chart-4": "#466494", "chart-5": "#334c82", "sidebar": "#dddfe2", "sidebar-foreground": "#333333", "sidebar-primary": "#cf4621", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#d6e4f0", "sidebar-accent-foreground": "#1e3a8a", "sidebar-border": "#e5e7eb", "sidebar-ring": "#e05d38" },
    dark: { "background": "#1c2433", "foreground": "#e5e5e5", "card": "#2a3040", "card-foreground": "#e5e5e5", "popover": "#262b38", "popover-foreground": "#e5e5e5", "primary": "#cf4621", "primary-foreground": "#ffffff", "secondary": "#2a303e", "secondary-foreground": "#e5e5e5", "muted": "#2a303e", "muted-foreground": "#a3a3a3", "accent": "#2a3656", "accent-foreground": "#bfdbfe", "destructive": "#f07676", "border": "#3d4354", "input": "#3d4354", "ring": "#e05d38", "su-brand": "#cf4621", "chart-1": "#86a7c8", "chart-2": "#e6a08f", "chart-3": "#5a7ca6", "chart-4": "#466494", "chart-5": "#334c82", "sidebar": "#2a303f", "sidebar-foreground": "#e5e5e5", "sidebar-primary": "#cf4621", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#2a3656", "sidebar-accent-foreground": "#bfdbfe", "sidebar-border": "#3d4354", "sidebar-ring": "#e05d38" },
  },
  /*
   * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#<specimen> @3fe7293 (specimen named per preset).
   * Style specimens turned into shadcn tokens: the palette and the corner radius of each style, with every text pair at
   * WCAG AA 4.5:1 or more and the ring and chart colours at 3:1 or more against the page and card.
   */
  {
    id: "frosted-glass",
    name: "Frosted Glass", // demos.json#style-glassmorphism.html
    radius: 0.875,
    light: { "background": "#e9f2f7", "foreground": "#0f2533", "card": "#f6fafc", "card-foreground": "#0f2533", "popover": "#ffffff", "popover-foreground": "#0f2533", "primary": "#0b6fa4", "primary-foreground": "#ffffff", "secondary": "#dbeaf2", "secondary-foreground": "#12384f", "muted": "#e0ecf2", "muted-foreground": "#4a6272", "accent": "#d6efef", "accent-foreground": "#0b4a4f", "destructive": "#c2253f", "border": "#cfe0ea", "input": "#bcd2df", "ring": "#2b8fc6", "chart-1": "#0b84c4", "chart-2": "#0f9488", "chart-3": "#7c6ae0", "chart-4": "#e0567a", "chart-5": "#d97706", "sidebar": "#e0ecf3", "sidebar-foreground": "#0f2533", "sidebar-primary": "#0b6fa4", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#cfe4ef", "sidebar-accent-foreground": "#0f2533", "sidebar-border": "#cbdde8", "sidebar-ring": "#2b8fc6" },
    dark: { "background": "#0a151d", "foreground": "#e3f1f8", "card": "#111f2a", "card-foreground": "#e3f1f8", "popover": "#152634", "popover-foreground": "#e3f1f8", "primary": "#7dd3fc", "primary-foreground": "#06202f", "secondary": "#1c303f", "secondary-foreground": "#e3f1f8", "muted": "#162733", "muted-foreground": "#9bb4c4", "accent": "#123a3e", "accent-foreground": "#c6f3f0", "destructive": "#fb7185", "border": "#22384a", "input": "#2c4659", "ring": "#7dd3fc", "chart-1": "#38bdf8", "chart-2": "#2dd4bf", "chart-3": "#a5b4fc", "chart-4": "#fb7185", "chart-5": "#fbbf24", "sidebar": "#0c1922", "sidebar-foreground": "#e3f1f8", "sidebar-primary": "#7dd3fc", "sidebar-primary-foreground": "#06202f", "sidebar-accent": "#1d3343", "sidebar-accent-foreground": "#e3f1f8", "sidebar-border": "#1f3343", "sidebar-ring": "#7dd3fc" },
  },
  {
    id: "soft-clay",
    name: "Soft Clay", // demos.json#style-claymorphism.html
    radius: 1.25,
    light: { "background": "#f5eefa", "foreground": "#3b2c4a", "card": "#fffaf6", "card-foreground": "#3b2c4a", "popover": "#fffdfa", "popover-foreground": "#3b2c4a", "primary": "#7650b8", "primary-foreground": "#ffffff", "secondary": "#ffe3d1", "secondary-foreground": "#5a3a24", "muted": "#eee3f5", "muted-foreground": "#66567a", "accent": "#d8f2e6", "accent-foreground": "#1f5a45", "destructive": "#b8304a", "border": "#e5d8ee", "input": "#dccbe8", "ring": "#8a68cc", "chart-1": "#8b6cd1", "chart-2": "#d8693a", "chart-3": "#2e8f69", "chart-4": "#d44d72", "chart-5": "#3b82c4", "sidebar": "#efe5f7", "sidebar-foreground": "#3b2c4a", "sidebar-primary": "#7650b8", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#e2d3f0", "sidebar-accent-foreground": "#3b2c4a", "sidebar-border": "#e0d0ec", "sidebar-ring": "#8a68cc" },
    dark: { "background": "#211a2a", "foreground": "#f3eaf9", "card": "#2c2337", "card-foreground": "#f3eaf9", "popover": "#30263c", "popover-foreground": "#f3eaf9", "primary": "#c4a9f5", "primary-foreground": "#24163a", "secondary": "#3c3447", "secondary-foreground": "#f3eaf9", "muted": "#33283f", "muted-foreground": "#b9a9c7", "accent": "#1e3c32", "accent-foreground": "#c9f0de", "destructive": "#f2879a", "border": "#3d3149", "input": "#4a3c56", "ring": "#b195ea", "chart-1": "#b69af0", "chart-2": "#f7a985", "chart-3": "#6fcca5", "chart-4": "#f08da4", "chart-5": "#8ab8ec", "sidebar": "#1c1624", "sidebar-foreground": "#f3eaf9", "sidebar-primary": "#c4a9f5", "sidebar-primary-foreground": "#24163a", "sidebar-accent": "#352a42", "sidebar-accent-foreground": "#f3eaf9", "sidebar-border": "#33283f", "sidebar-ring": "#b195ea" },
  },
  {
    id: "swiss-grid",
    name: "Swiss Grid", // demos.json#style-swiss-style.html
    radius: 0,
    light: { "background": "#ffffff", "foreground": "#111111", "card": "#ffffff", "card-foreground": "#111111", "popover": "#ffffff", "popover-foreground": "#111111", "primary": "#d7000f", "primary-foreground": "#ffffff", "secondary": "#f0f0f0", "secondary-foreground": "#111111", "muted": "#f2f2f2", "muted-foreground": "#555555", "accent": "#ebebeb", "accent-foreground": "#111111", "destructive": "#9e0010", "border": "#d6d6d6", "input": "#9a9a9a", "ring": "#111111", "chart-1": "#e30613", "chart-2": "#111111", "chart-3": "#555555", "chart-4": "#8c8c8c", "chart-5": "#a30410", "sidebar": "#f5f5f5", "sidebar-foreground": "#111111", "sidebar-primary": "#111111", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#e4e4e4", "sidebar-accent-foreground": "#111111", "sidebar-border": "#d6d6d6", "sidebar-ring": "#111111" },
    dark: { "background": "#0d0d0d", "foreground": "#f5f5f5", "card": "#161616", "card-foreground": "#f5f5f5", "popover": "#181818", "popover-foreground": "#f5f5f5", "primary": "#ff4a3d", "primary-foreground": "#0d0d0d", "secondary": "#262626", "secondary-foreground": "#f5f5f5", "muted": "#1f1f1f", "muted-foreground": "#a3a3a3", "accent": "#2a2a2a", "accent-foreground": "#f5f5f5", "destructive": "#ff8a80", "border": "#333333", "input": "#5a5a5a", "ring": "#f5f5f5", "chart-1": "#ff4a3d", "chart-2": "#f5f5f5", "chart-3": "#bdbdbd", "chart-4": "#8c8c8c", "chart-5": "#ffb0a8", "sidebar": "#0d0d0d", "sidebar-foreground": "#f5f5f5", "sidebar-primary": "#f5f5f5", "sidebar-primary-foreground": "#0d0d0d", "sidebar-accent": "#262626", "sidebar-accent-foreground": "#f5f5f5", "sidebar-border": "#2a2a2a", "sidebar-ring": "#f5f5f5" },
  },
  {
    id: "bauhaus-primary",
    name: "Bauhaus", // demos.json#style-bauhaus.html
    radius: 0,
    light: { "background": "#f2eee3", "foreground": "#141414", "card": "#faf7ef", "card-foreground": "#141414", "popover": "#ffffff", "popover-foreground": "#141414", "primary": "#0057a8", "primary-foreground": "#ffffff", "secondary": "#e2dbc7", "secondary-foreground": "#141414", "muted": "#e7e2d4", "muted-foreground": "#57524a", "accent": "#e6dfcb", "accent-foreground": "#141414", "destructive": "#c1000e", "border": "#141414", "input": "#141414", "ring": "#e3000f", "su-brand": "#e3000f", "chart-1": "#e3000f", "chart-2": "#0057a8", "chart-3": "#d96500", "chart-4": "#141414", "chart-5": "#8a8474", "sidebar": "#eae4d5", "sidebar-foreground": "#141414", "sidebar-primary": "#d0000e", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#ffd300", "sidebar-accent-foreground": "#141414", "sidebar-border": "#141414", "sidebar-ring": "#0057a8" },
    dark: { "background": "#141414", "foreground": "#f2eee3", "card": "#1e1d1b", "card-foreground": "#f2eee3", "popover": "#22211e", "popover-foreground": "#f2eee3", "primary": "#5aa2ff", "primary-foreground": "#0b0b0b", "secondary": "#36332c", "secondary-foreground": "#f2eee3", "muted": "#262522", "muted-foreground": "#b0aa9a", "accent": "#2f2d28", "accent-foreground": "#f2eee3", "destructive": "#ff6b5f", "border": "#d8d2c2", "input": "#d8d2c2", "ring": "#ff5a4f", "su-brand": "#ff4a3d", "chart-1": "#ff4a3d", "chart-2": "#5aa2ff", "chart-3": "#ffd300", "chart-4": "#f2eee3", "chart-5": "#8a8474", "sidebar": "#0f0f0f", "sidebar-foreground": "#f2eee3", "sidebar-primary": "#ff5a4f", "sidebar-primary-foreground": "#141414", "sidebar-accent": "#ffd300", "sidebar-accent-foreground": "#141414", "sidebar-border": "#d8d2c2", "sidebar-ring": "#5aa2ff" },
  },
  {
    id: "art-deco-gold",
    name: "Art Deco", // demos.json#style-art-deco.html
    radius: 0.375,
    light: { "background": "#f7f1e1", "foreground": "#1a1712", "card": "#fffaf0", "card-foreground": "#1a1712", "popover": "#fffaf0", "popover-foreground": "#1a1712", "primary": "#0b0b0e", "primary-foreground": "#e6c766", "secondary": "#efe2b8", "secondary-foreground": "#3d3010", "muted": "#efe7d2", "muted-foreground": "#695b3c", "accent": "#f0dc9a", "accent-foreground": "#2b2208", "destructive": "#a1271b", "border": "#d9c79a", "input": "#c9b37e", "ring": "#9c7f22", "chart-1": "#a7841a", "chart-2": "#1f5f4a", "chart-3": "#7a2335", "chart-4": "#0b0b0e", "chart-5": "#3d5a80", "sidebar": "#121215", "sidebar-foreground": "#efe3bf", "sidebar-primary": "#c9a227", "sidebar-primary-foreground": "#0b0b0e", "sidebar-accent": "#2a2516", "sidebar-accent-foreground": "#f0dc9a", "sidebar-border": "#3a3320", "sidebar-ring": "#c9a227" },
    dark: { "background": "#0b0b0e", "foreground": "#efe3bf", "card": "#131317", "card-foreground": "#efe3bf", "popover": "#16161a", "popover-foreground": "#efe3bf", "primary": "#c9a227", "primary-foreground": "#0b0b0e", "secondary": "#2b261a", "secondary-foreground": "#f0dc9a", "muted": "#19181b", "muted-foreground": "#b3a57a", "accent": "#2a2414", "accent-foreground": "#f0dc9a", "destructive": "#f08a7a", "border": "#3a3320", "input": "#4a4128", "ring": "#c9a227", "chart-1": "#c9a227", "chart-2": "#3fa37f", "chart-3": "#c75b6e", "chart-4": "#e6c766", "chart-5": "#8a8f99", "sidebar": "#08080a", "sidebar-foreground": "#efe3bf", "sidebar-primary": "#c9a227", "sidebar-primary-foreground": "#0b0b0e", "sidebar-accent": "#2a2414", "sidebar-accent-foreground": "#f0dc9a", "sidebar-border": "#2e2a1c", "sidebar-ring": "#c9a227" },
  },
  {
    id: "terminal-green",
    name: "Terminal", // demos.json#style-terminal-hacker.html
    radius: 0,
    light: { "background": "#f3f7f2", "foreground": "#0f2914", "card": "#fafdf9", "card-foreground": "#0f2914", "popover": "#ffffff", "popover-foreground": "#0f2914", "primary": "#0a7a2a", "primary-foreground": "#ffffff", "secondary": "#e1eee2", "secondary-foreground": "#0f2914", "muted": "#e6eee5", "muted-foreground": "#3f5f45", "accent": "#d3ecd6", "accent-foreground": "#0b3d17", "destructive": "#b3261e", "border": "#c5d6c6", "input": "#a9c0ab", "ring": "#0a7a2a", "chart-1": "#118a33", "chart-2": "#c27c0e", "chart-3": "#0e7c86", "chart-4": "#5d9e6c", "chart-5": "#6b7280", "sidebar": "#e8f0e7", "sidebar-foreground": "#0f2914", "sidebar-primary": "#0a7a2a", "sidebar-primary-foreground": "#ffffff", "sidebar-accent": "#d3ecd6", "sidebar-accent-foreground": "#0b3d17", "sidebar-border": "#c5d6c6", "sidebar-ring": "#0a7a2a" },
    dark: { "background": "#050805", "foreground": "#a6f5b5", "card": "#0a110b", "card-foreground": "#a6f5b5", "popover": "#0c140d", "popover-foreground": "#a6f5b5", "primary": "#00ff41", "primary-foreground": "#031005", "secondary": "#16351f", "secondary-foreground": "#a6f5b5", "muted": "#0d1a10", "muted-foreground": "#5fbf75", "accent": "#12301a", "accent-foreground": "#b8ffc6", "destructive": "#ff5f56", "border": "#16391f", "input": "#1f4d2a", "ring": "#00ff41", "chart-1": "#00ff41", "chart-2": "#ffb000", "chart-3": "#27d3e0", "chart-4": "#7dff9b", "chart-5": "#3a7d4a", "sidebar": "#030603", "sidebar-foreground": "#a6f5b5", "sidebar-primary": "#00ff41", "sidebar-primary-foreground": "#031005", "sidebar-accent": "#12301a", "sidebar-accent-foreground": "#b8ffc6", "sidebar-border": "#143520", "sidebar-ring": "#00ff41" },
  },
  {
    id: "risograph-ink",
    name: "Risograph", // demos.json#style-risograph.html
    radius: 0.375,
    light: { "background": "#f6f1e7", "foreground": "#1a1a1a", "card": "#fbf8f1", "card-foreground": "#1a1a1a", "popover": "#fffdf8", "popover-foreground": "#1a1a1a", "primary": "#c4136c", "primary-foreground": "#ffffff", "secondary": "#e8e0cf", "secondary-foreground": "#1a1a1a", "muted": "#ece5d6", "muted-foreground": "#5a554b", "accent": "#d4f1f8", "accent-foreground": "#004a5c", "destructive": "#b3261e", "border": "#d8cfbd", "input": "#c4b9a2", "ring": "#c4136c", "chart-1": "#e0218a", "chart-2": "#0089a8", "chart-3": "#00875a", "chart-4": "#1a1a1a", "chart-5": "#d9621a", "sidebar": "#efe8da", "sidebar-foreground": "#1a1a1a", "sidebar-primary": "#1a1a1a", "sidebar-primary-foreground": "#f6f1e7", "sidebar-accent": "#ffd60a", "sidebar-accent-foreground": "#1a1a1a", "sidebar-border": "#d8cfbd", "sidebar-ring": "#c4136c" },
    dark: { "background": "#17161a", "foreground": "#f6f1e7", "card": "#201e23", "card-foreground": "#f6f1e7", "popover": "#231f26", "popover-foreground": "#f6f1e7", "primary": "#ff5cae", "primary-foreground": "#17161a", "secondary": "#302c35", "secondary-foreground": "#f6f1e7", "muted": "#242227", "muted-foreground": "#b0a99c", "accent": "#0f3a45", "accent-foreground": "#bff0fb", "destructive": "#ff7a6b", "border": "#36333b", "input": "#4a4550", "ring": "#ff5cae", "chart-1": "#ff5cae", "chart-2": "#33c6e6", "chart-3": "#2fc28a", "chart-4": "#f6f1e7", "chart-5": "#ff9a5c", "sidebar": "#121115", "sidebar-foreground": "#f6f1e7", "sidebar-primary": "#ff5cae", "sidebar-primary-foreground": "#17161a", "sidebar-accent": "#ffd60a", "sidebar-accent-foreground": "#17161a", "sidebar-border": "#2b2830", "sidebar-ring": "#ff5cae" },
  },
];
