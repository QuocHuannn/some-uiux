"use client";
/** @registry name="holographic-sheen" type="ui" title="Holographic Sheen" description="A foil finish for a card, a pass or a badge: bands of your theme colours that shift as the pointer moves over it, a soft glare under the pointer and a fine diffraction texture. Always on with a slow idle drift, or only on hover and keyboard focus. Transform and opacity only; still with reduced motion, paused offscreen." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#style-holographic.html @3fe7293.

/**
 * HolographicSheen: the foil sits behind the content (above the card's own fill), so text stays crisp and keeps
 * its colour; only a soft glare goes over the content. The foil is one wide band of colours moved sideways with a
 * transform: where the pointer is decides which colours sit under it, which reads as the surface catching light
 * at another angle. The pointer (and focus-visible inside) is tracked by Spotlight's `usePointerLight`: one rAF
 * loop only while something moves, off on touch, placed once with reduced motion. The idle drift is a CSS
 * animation that pauses offscreen, in hidden tabs and with reduced motion.
 */

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { usePointerLight } from "../spotlight/spotlight";

export type HolographicTrigger = "always" | "hover";

/** The default foil: the colourful chart tokens. */
export const HOLO_COLORS = ["chart-1", "chart-3", "chart-4", "chart-5"];

const TOKENS: Record<string, true> = { primary: true, ring: true, foreground: true, "chart-1": true, "chart-2": true, "chart-3": true, "chart-4": true, "chart-5": true };

/** A theme token ("chart-1", "primary"), a CSS variable ("--brand") or any CSS colour. */
function cssColor(c: string): string {
  const v = c.trim();
  if (v.startsWith("--")) return `var(${v})`;
  return Object.hasOwn(TOKENS, v) ? `var(--${v})` : v;
}

/** The foil band: each colour, then a pale silver stop, repeated twice so a shift never runs off the end. */
export function foilGradient(colors: string[]): string {
  const list = (colors.length ? colors : HOLO_COLORS).map(cssColor);
  const silver = "color-mix(in oklab, var(--background) 70%, transparent)";
  const seq = [...list, ...list, list[0]];
  const step = 100 / (seq.length - 1);
  const stops = seq.flatMap((c, i) => {
    const at = i * step;
    return i < seq.length - 1 ? [`color-mix(in oklab, ${c} 62%, transparent) ${at.toFixed(2)}%`, `${silver} ${(at + step / 2).toFixed(2)}%`] : [`color-mix(in oklab, ${c} 62%, transparent) ${at.toFixed(2)}%`];
  });
  return `linear-gradient(105deg, ${stops.join(", ")})`;
}

export interface HolographicSheenProps {
  children?: ReactNode;
  /** always: the foil shows at rest with a slow drift and follows the pointer. hover: it fades in on hover and keyboard focus only. Default "always". */
  trigger?: HolographicTrigger;
  /** Strength of the foil and glare, 0 to 1.5. Default 1. */
  intensity?: number;
  /** Foil colours: theme tokens, CSS variables or CSS colours. Default HOLO_COLORS (chart-1, 3, 4, 5). */
  colors?: string[];
  /** A soft light that follows the pointer over the content. Default true. */
  glare?: boolean;
  /** Fine diffraction lines over the foil. Default true. */
  texture?: boolean;
  /** Holds the idle drift. It also holds offscreen, in hidden tabs and with prefers-reduced-motion. */
  paused?: boolean;
  /** Turns the pointer response off (the foil stays as at rest). */
  disabled?: boolean;
  /** The surface: radius, border, padding, fill. Default "rounded-2xl border bg-card p-6". */
  className?: string;
  style?: CSSProperties;
}

const GLARE = 280;

const CSS = `
${MOTION_GATE}
[data-su-holo] { --su-holo-base: 0.42; }
.dark [data-su-holo] { --su-holo-base: 0.34; }
[data-su-holo] .su-holo-drift { animation: su-holo-drift 14s var(--su-ease-inout, ease-in-out) infinite alternate; }
[data-su-holo]:hover .su-holo-drift { animation-play-state: paused; }
[data-su-holo][data-trigger="hover"] .su-holo-drift { animation: none; }
[data-su-holo] .su-holo-glare { mix-blend-mode: soft-light; }
.dark [data-su-holo] .su-holo-glare { mix-blend-mode: overlay; }
@media (forced-colors: active) { [data-su-holo] .su-holo-layer { display: none; } }
`;

export function HolographicSheen({ children, trigger = "always", intensity = 1, colors = HOLO_COLORS, glare = true, texture = true, paused, disabled, className, style }: HolographicSheenProps) {
  const root = useRef<HTMLDivElement>(null);
  const foilLayer = useRef<HTMLSpanElement>(null);
  const foil = useRef<HTMLSpanElement>(null);
  const glareLayer = useRef<HTMLSpanElement>(null);
  const glareBlob = useRef<HTMLSpanElement>(null);
  const { live } = useLive(root, paused);
  const k = Math.min(1.5, Math.max(0, intensity));
  const triggerRef = useRef(trigger);
  useLayoutEffect(() => {
    triggerRef.current = trigger;
  });

  usePointerLight(
    root,
    ({ x, y, o }) => {
      const el = root.current;
      if (!el) return;
      const w = el.offsetWidth || 1;
      const h = el.offsetHeight || 1;
      // -0.5..0.5 across the surface; the vertical position counts half, like tilting a card toward you.
      const t = (x / w - 0.5 + (y / h - 0.5) * 0.5) * o;
      if (foil.current) foil.current.style.transform = `translate3d(${(-t * w * 0.9).toFixed(1)}px, 0, 0)`;
      if (foilLayer.current) foilLayer.current.style.opacity = triggerRef.current === "hover" ? o.toFixed(3) : "1";
      if (glareLayer.current) glareLayer.current.style.opacity = o.toFixed(3);
      if (glareBlob.current) glareBlob.current.style.transform = `translate3d(${(x - GLARE / 2).toFixed(1)}px, ${(y - GLARE / 2).toFixed(1)}px, 0)`;
    },
    { follow: 0.14, disabled },
  );

  const vars = { "--su-holo-k": k } as CSSProperties;
  return (
    <div
      ref={root}
      data-slot="holographic-sheen"
      data-su-holo=""
      data-su-ill="holographic-sheen"
      data-live={live}
      data-trigger={trigger}
      className={cn("relative isolate overflow-hidden rounded-2xl border bg-card p-6 text-card-foreground", className)}
      style={{ ...vars, ...style }}
    >
      <style href="su-holographic-sheen" precedence="default">
        {CSS}
      </style>
      <span
        ref={foilLayer}
        aria-hidden="true"
        className="su-holo-layer pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        style={{ opacity: trigger === "hover" ? 0 : 1 }}
      >
        <span className="absolute inset-0" style={{ opacity: `calc(var(--su-holo-base) * var(--su-holo-k))` }}>
          <span className="su-holo-drift absolute inset-y-0 -left-full w-[300%]">
            <span ref={foil} className="absolute inset-0 will-change-transform" style={{ background: foilGradient(colors) }} />
          </span>
        </span>
        {texture && (
          <span
            className="absolute inset-0"
            style={{
              opacity: `calc(0.45 * var(--su-holo-k))`,
              background: "repeating-linear-gradient(-62deg, transparent 0 3px, color-mix(in oklab, var(--foreground) 6%, transparent) 3px 4px)",
            }}
          />
        )}
      </span>
      {children}
      {glare && (
        <span ref={glareLayer} aria-hidden="true" className="su-holo-layer pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" style={{ opacity: 0 }}>
          <span
            ref={glareBlob}
            className="su-holo-glare absolute top-0 left-0 rounded-full will-change-transform"
            style={{ width: GLARE, height: GLARE, opacity: Math.min(1, 0.85 * k), background: "radial-gradient(circle closest-side, white, color-mix(in oklab, white 35%, transparent) 45%, transparent)" }}
          />
        </span>
      )}
    </div>
  );
}

export default HolographicSheen;
