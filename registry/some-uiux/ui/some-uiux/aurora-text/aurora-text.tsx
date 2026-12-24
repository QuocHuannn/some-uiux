"use client";
/** @registry name="aurora-text" type="ui" title="Aurora Text" description="A headline phrase lit from inside by soft colour fields that drift through the letters in different directions, with a soft glow round the letters. Real, selectable text that wraps like any text; contrast-safe defaults in light and dark; pauses offscreen and holds still under reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/aurora-text.tsx @56da040.

import { useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TEXT_GATE, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export interface AuroraTextProps {
  children: ReactNode;
  /**
   * Two to five colours for the light, any CSS colours or theme tokens (var(--chart-1)…). Default an indigo, cyan,
   * violet and pink set that keeps large text readable on light and dark pages; a theme's --su-brand replaces the indigo.
   */
  colors?: string[];
  /** Seconds for the light to drift from one end of its path to the other. Default 10. */
  speed?: number;
  /** "loop" drifts all the time (default), "hover" only while pointed at, "none" holds still. */
  motion?: "loop" | "hover" | "none";
  /** A soft glow round the letters in the first colour. Default true. */
  glow?: boolean;
  /** Element to render. Default span. */
  as?: ElementType;
  paused?: boolean;
  className?: string;
}

/** The default light: theme-aware CSS variables (defined with the item's CSS), darker shades in light mode, lighter in dark. A theme's `--su-brand` takes the first place. */
export const AURORA_COLORS = ["var(--su-brand, var(--su-aurora-1))", "var(--su-aurora-2)", "var(--su-aurora-3)", "var(--su-aurora-4)"];

/** Where each field sits in the text box and how big it is, in % of the box. Four fields; colours repeat to fill them. */
const FIELDS = [
  { size: "75% 190%" },
  { size: "65% 170%" },
  { size: "80% 200%" },
  { size: "60% 160%" },
];

/**
 * The fill: four soft radial fields (one per colour, colours cycling to fill four) over a base gradient of the same
 * colours, so every letter always has colour even where no field sits. Animating background-position moves each
 * field on its own path.
 */
export function auroraImage(colors: string[]): { image: string; size: string } {
  const list = colors.length >= 2 ? colors.slice(0, 5) : AURORA_COLORS;
  const fields = FIELDS.map((_, i) => {
    const c = list[i % list.length] ?? "currentColor";
    return `radial-gradient(closest-side, ${c}, color-mix(in oklab, ${c} 55%, transparent) 55%, transparent)`;
  });
  const base = `linear-gradient(115deg, ${[...list, list[0]].join(", ")})`;
  return { image: [...fields, base].join(", "), size: [...FIELDS.map((f) => f.size), "100% 100%"].join(", ") };
}

/**
 * A phrase lit from inside: four soft colour fields drift through the letters in different directions over a base
 * gradient, with a soft glow round the letters. Unlike Gradient Text (one gradient flowing sideways) the light
 * moves in two dimensions and the colours mix. The text stays real text, read and selected as written, and wraps
 * like any text. Use it on one short phrase per view, in large type. Pauses offscreen and in hidden tabs; reduced
 * motion holds the light still.
 */
export function AuroraText({ children, colors, speed = 10, motion = "loop", glow = true, as, paused, className }: AuroraTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live } = useLive(root, paused || motion === "none");
  const Tag = (as ?? "span") as ElementType;
  const list = colors && colors.length >= 2 ? colors : AURORA_COLORS;
  const { image, size } = auroraImage(list);
  const duration = `${Math.max(2, speed)}s`;
  const fill: CSSProperties = {
    backgroundImage: image,
    backgroundSize: size,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    color: "transparent",
    animationDuration: duration,
    // A drop shadow follows the letters wherever the phrase wraps, unlike a positioned copy.
    filter: glow ? `drop-shadow(0 0 0.16em color-mix(in oklab, ${list[0]} 38%, transparent))` : undefined,
  };

  return (
    <Tag ref={root} data-su-text="aurora" data-live={live} data-motion={motion} className={cn("inline", className)}>
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      <span data-at-fill style={fill}>
        {children}
      </span>
    </Tag>
  );
}

export default AuroraText;
