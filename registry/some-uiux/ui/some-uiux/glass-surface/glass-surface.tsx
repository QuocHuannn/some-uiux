/** @registry name="glass-surface" type="ui" title="Glass Surface" description="A translucent, frosted surface for panels, toolbars and popovers that float over a photo, a gradient or scrolling content. Three materials (thin, regular, thick), a theme tint, a hairline edge with a soft top light, and a solid fallback for reduced transparency, missing backdrop-filter or when you turn it off." */

/**
 * GlassSurface: a box whose backdrop shows through, blurred and a little more saturated, under a wash of the page
 * background. The wash is strong enough that body text keeps its contrast on busy pictures, and it turns solid
 * (the same tint, fully opaque) when the reader asks for less transparency, when the browser cannot blur the
 * backdrop, or when `translucent` is false. Everything is CSS: no measuring, no JS after render.
 */

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#vibrancy.html @3fe7293.

import { cn } from "@/lib/some-uiux/utils";

export type GlassMaterial = "thin" | "regular" | "thick";
export type GlassElevation = "none" | "sm" | "md" | "lg";
type GlassElement = "div" | "section" | "aside" | "header" | "footer" | "nav" | "figure";

/** Blur radius in px and how much of the page background washes over the backdrop, per material. */
export const GLASS_MATERIALS: Record<GlassMaterial, { blur: number; wash: number }> = {
  thin: { blur: 10, wash: 0.52 },
  regular: { blur: 20, wash: 0.66 },
  thick: { blur: 32, wash: 0.8 },
};

const TOKENS: Record<string, true> = Object.fromEntries(
  ["primary", "secondary", "accent", "muted", "card", "popover", "background", "foreground", "ring", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"].map((t) => [t, true]),
);

/** A theme token ("primary", "chart-2"), a CSS variable ("--brand") or any CSS colour. */
export function glassColor(color: string): string {
  const c = color.trim();
  if (c.startsWith("--")) return `var(${c})`;
  return Object.hasOwn(TOKENS, c) ? `var(--${c})` : c;
}

export interface GlassSurfaceProps extends Omit<HTMLAttributes<HTMLElement>, "color"> {
  /** How frosted: thin shows the most of what is behind, thick the least. Default "regular". */
  material?: GlassMaterial;
  /** A colour cast mixed into the wash: a theme token ("primary", "chart-2"), a CSS variable or any colour. Default none. */
  tint?: string;
  /** How much of the tint goes into the wash, 0 to 0.5. Default 0.14. Text stays in the foreground colour. */
  tintStrength?: number;
  /** Colour boost of the blurred backdrop, 1 to 2. Default 1.6. */
  saturate?: number;
  /** false: a solid surface in the same tint (also used for reduced transparency and without backdrop-filter). Default true. */
  translucent?: boolean;
  /** A hairline border and a soft light along the top edge. Default true. */
  edge?: boolean;
  /** Drop shadow. Default "md". */
  elevation?: GlassElevation;
  /** The element to render. Default "div". */
  as?: GlassElement;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const SHADOW: Record<GlassElevation, string> = {
  none: "0 0 #0000",
  sm: "0 1px 2px color-mix(in oklab, black 8%, transparent), 0 4px 12px -4px color-mix(in oklab, black 12%, transparent)",
  md: "0 2px 4px color-mix(in oklab, black 6%, transparent), 0 16px 32px -12px color-mix(in oklab, black 22%, transparent)",
  lg: "0 4px 8px color-mix(in oklab, black 6%, transparent), 0 28px 56px -16px color-mix(in oklab, black 32%, transparent)",
};

const CSS = `
[data-su-glass] {
  --su-glass-fill: color-mix(in oklab, var(--su-glass-tint, var(--background)) calc(var(--su-glass-tint-amt, 0) * 100%), var(--background));
  background-color: color-mix(in oklab, var(--su-glass-fill) calc(var(--su-glass-wash) * 100%), transparent);
  -webkit-backdrop-filter: blur(var(--su-glass-blur)) saturate(var(--su-glass-sat));
  backdrop-filter: blur(var(--su-glass-blur)) saturate(var(--su-glass-sat));
  box-shadow: var(--su-glass-light, 0 0 #0000), var(--su-glass-shadow);
  transition: background-color var(--su-dur-base, 200ms) var(--su-ease-out, ease-out);
}
[data-su-glass][data-edge="true"] {
  border: 1px solid color-mix(in oklab, var(--foreground) 11%, transparent);
  --su-glass-light: inset 0 1px 0 0 color-mix(in oklab, white 42%, transparent);
}
.dark [data-su-glass][data-edge="true"] { --su-glass-light: inset 0 1px 0 0 color-mix(in oklab, white 9%, transparent); }
[data-su-glass][data-translucent="false"] { background-color: var(--su-glass-fill); -webkit-backdrop-filter: none; backdrop-filter: none; }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  [data-su-glass] { background-color: var(--su-glass-fill); }
}
@media (prefers-reduced-transparency: reduce) {
  [data-su-glass] { background-color: var(--su-glass-fill); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-reduced-motion: reduce) { [data-su-glass] { transition: none; } }
@media (forced-colors: active) { [data-su-glass] { border: 1px solid CanvasText; } }
`;

export function GlassSurface({
  material = "regular",
  tint,
  tintStrength = 0.14,
  saturate = 1.6,
  translucent = true,
  edge = true,
  elevation = "md",
  as: Tag = "div",
  className,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const m = GLASS_MATERIALS[material] ?? GLASS_MATERIALS.regular;
  const vars = {
    "--su-glass-blur": `${m.blur}px`,
    "--su-glass-wash": m.wash,
    "--su-glass-sat": Math.min(2, Math.max(1, saturate)),
    "--su-glass-shadow": SHADOW[elevation] ?? SHADOW.md,
    ...(tint ? { "--su-glass-tint": glassColor(tint), "--su-glass-tint-amt": Math.min(0.5, Math.max(0, tintStrength)) } : null),
  } as CSSProperties;
  return (
    <Tag
      data-slot="glass-surface"
      data-su-glass=""
      data-material={material}
      data-edge={edge}
      data-translucent={translucent}
      className={cn("relative rounded-2xl text-foreground", className)}
      style={{ ...vars, ...style }}
      {...rest}
    >
      <style href="su-glass-surface" precedence="default">
        {CSS}
      </style>
      {children}
    </Tag>
  );
}

export default GlassSurface;
