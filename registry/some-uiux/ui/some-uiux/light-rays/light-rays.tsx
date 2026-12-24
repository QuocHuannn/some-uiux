"use client";
/** @registry name="light-rays" type="block" title="Light Rays" description="Soft beams of light fanning down from above your content, each fading in and swaying on its own slow cycle. CSS transform and opacity only, no blur filter." */

/**
 * Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/light-rays.tsx @2ef6969.
 *
 * Light Rays: a few soft beams hinged at the top edge, fanning out from a source above the box. Each beam fades in,
 * swings a degree or two and fades out on its own cycle, so the light never pulses in step. The beams are radial
 * gradients (soft at the sides and the far end), so no blur filter and no blend mode: the page only composites a
 * handful of transformed layers. The layout is seeded, so server and client draw the same beams.
 */

import { useMemo, useRef, type CSSProperties } from "react";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, mulberry32, speedScale, tokenColor, withAlpha, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

/** A beam's cross-section: dark at the edges, full in the middle, eased so the sides read as soft light. */
const BEAM_MASK = "linear-gradient(to right, transparent, rgb(0 0 0 / 0.3) 22%, #000 50%, rgb(0 0 0 / 0.3) 78%, transparent)";

export interface LightRaysProps extends BackgroundProps {
  /** Number of beams at medium density. Default 7. */
  count?: number;
  /** How far the beams reach down, as a CSS length (a share of the box by default). Default "100%". */
  length?: string;
  /** Seconds for one beam's fade-in, sway and fade-out at speed 1. Default 14. */
  cycle?: number;
  /** Seed for where the beams sit. Default 9. */
  seed?: number;
}

export interface LightRay {
  /** Hinge position across the top, in % of the width. */
  left: number;
  /** Lean in degrees (positive leans the far end left, so the beams fan out from the middle). */
  rotate: number;
  /** Width in px at the hinge. */
  width: number;
  /** Sway either side of the lean, in degrees. */
  swing: number;
  /** Brightest opacity, 0–1. */
  peak: number;
  /** Cycle length as a share of `cycle`. */
  span: number;
  /** Where in its cycle the beam starts, 0–1. */
  phase: number;
}

/** Seeded beams, fanned out from a source above the middle. */
export function lightRays(count: number, seed = 9): LightRay[] {
  const rng = mulberry32(seed * 2654435761);
  const n = Math.max(0, Math.round(count));
  return Array.from({ length: n }, (_, i) => {
    // Spread the hinges evenly, then jitter, so beams never bunch up on one side.
    const slot = n > 1 ? i / (n - 1) : 0.5;
    const left = 8 + slot * 84 + (rng() - 0.5) * (70 / Math.max(1, n));
    return {
      left,
      rotate: (50 - left) * 0.42 + (rng() - 0.5) * 10,
      width: 70 + rng() * 110,
      swing: 0.8 + rng() * 1.8,
      peak: 0.55 + rng() * 0.45,
      span: 0.75 + rng() * 0.5,
      phase: rng(),
    };
  });
}

/**
 * Soft beams of light fanning down from the top edge behind your content. Size the box with className; the beams
 * hinge on its top edge. Pauses offscreen, in hidden tabs and on `paused`; reduced motion shows the beams still.
 */
export function LightRays({
  density,
  speed,
  color,
  mask = "top",
  focus,
  intensity,
  paused,
  count = 7,
  length = "100%",
  cycle = 14,
  seed = 9,
  className,
  style,
  children,
}: LightRaysProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  // Default: the accent, falling back to the chart accent token, so beams carry the theme on light and dark pages.
  const ink = color ? tokenColor(color) : "var(--su-accent, var(--su-brand, var(--chart-1)))";
  const rays = useMemo(() => lightRays(count * densityScale(density), seed), [count, density, seed]);
  const base = Math.max(1, cycle) / Math.max(0.05, s);

  return (
    <BackgroundFrame
      ref={root}
      name="light-rays"
      live={live}
      mask={mask}
      focus={focus}
      className={className}
      style={style}
      layer={
        <div className="absolute inset-0 opacity-[0.85] dark:opacity-100">
          {/* The source: two still pools of light along the top edge. */}
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 55% 45% at 30% 0%, ${withAlpha(ink, 0.2 * k)}, transparent 70%), radial-gradient(ellipse 50% 40% at 72% 0%, ${withAlpha(ink, 0.16 * k)}, transparent 75%)` }} />
          {rays.map((r, i) => {
            const dur = base * r.span;
            return (
              <div
                key={i}
                className="absolute -top-[6%] origin-top will-change-transform"
                style={
                  {
                    left: `${r.left.toFixed(2)}%`,
                    width: r.width.toFixed(0) + "px",
                    height: length,
                    // A beam: bright at the hinge and fading along its length (the fill), soft on both sides (the mask).
                    background: `linear-gradient(to bottom, ${withAlpha(ink, 0.5 * k)}, ${withAlpha(ink, 0.22 * k)} 40%, transparent 100%)`,
                    maskImage: BEAM_MASK,
                    WebkitMaskImage: BEAM_MASK,
                    // The still frame (reduced motion): every beam at its lean, part lit.
                    transform: "translateX(-50%) rotate(var(--su-ray-rotate))",
                    opacity: (r.peak * 0.7).toFixed(2),
                    "--su-ray-rotate": `${r.rotate.toFixed(2)}deg`,
                    "--su-ray-swing": `${r.swing.toFixed(2)}deg`,
                    "--su-ray-peak": r.peak.toFixed(2),
                    animationName: "su-light-ray",
                    animationDuration: `${dur.toFixed(2)}s`,
                    animationTimingFunction: "var(--su-ease-inout, cubic-bezier(.65,0,.35,1))",
                    animationIterationCount: "infinite",
                    animationDelay: `${(-r.phase * dur).toFixed(2)}s`,
                    animationPlayState: s === 0 ? "paused" : undefined,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      }
    >
      {children}
    </BackgroundFrame>
  );
}

export default LightRays;
