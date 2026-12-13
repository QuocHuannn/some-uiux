"use client";
/** @registry name="ripple" type="block" title="Ripple" description="Concentric rings breathing out from the centre behind a logo, an icon or a call to action. CSS transform only." */

/**
 * Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/ripple.tsx @2ef6969.
 *
 * Ripple: rings around the middle of the box, each fainter than the one inside it, that ease in and out in a wave
 * travelling outward. Only `transform` animates (scale), so the rings stay on the compositor. Put the thing the
 * rings point at (a logo, an avatar, a button) in the middle as a child.
 */

import { useRef, type CSSProperties } from "react";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, speedScale, tokenColor, withAlpha, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

/** The rings' own fade: solid around the hub, gone at every edge of the box. */
const RING_FADE = "radial-gradient(ellipse 50% 50% at 50% 50%, #000 45%, transparent 100%)";

export interface RippleProps extends BackgroundProps {
  /** Diameter of the innermost ring in px. Default 210. */
  size?: number;
  /** Added to the diameter per ring, in px. Default 70. */
  gap?: number;
  /** Number of rings at medium density. Default 8. */
  count?: number;
  /** Seconds for one breath at speed 1. Default 2.4. */
  cycle?: number;
}

export interface RippleRing {
  /** Diameter in px. */
  size: number;
  /** Fill and stroke strength, 0–1, fading outward. */
  alpha: number;
  /** Seconds after the innermost ring. */
  delay: number;
}

/** Rings from the inside out: each wider and fainter, the wave reaching it a beat later. */
export function rippleRings(count: number, size = 210, gap = 70): RippleRing[] {
  const n = Math.max(1, Math.min(16, Math.round(count)));
  return Array.from({ length: n }, (_, i) => ({ size: size + i * gap, alpha: Math.max(0.04, 1 - i / n), delay: i * 0.08 }));
}

/**
 * Concentric rings breathing out from the centre of the box. Children sit above them, centred if you lay them out
 * that way. Pauses offscreen, in hidden tabs and on `paused`; reduced motion shows the rings still.
 */
export function Ripple({
  density,
  speed,
  color,
  mask = "none",
  focus,
  intensity,
  paused,
  size = 210,
  gap = 70,
  count = 8,
  cycle = 2.4,
  className,
  style,
  children,
}: RippleProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const ink = tokenColor(color);
  const rings = rippleRings(count * densityScale(density), Math.max(8, size), Math.max(4, gap));
  const dur = Math.max(0.4, cycle) / Math.max(0.05, s);

  return (
    <BackgroundFrame
      ref={root}
      name="ripple"
      live={live}
      mask={mask}
      focus={focus}
      className={className}
      style={style}
      layer={
        // The rings outgrow the box, so they fade to nothing before every edge (an ellipse reaching 0 at each side):
        // no ring ever ends on a hard line, whatever `mask` adds on top.
        <div className="absolute inset-0" style={{ maskImage: RING_FADE, WebkitMaskImage: RING_FADE }}>
          {/* Drawn outside in, so each inner ring sits on top of the wider one around it. */}
          {rings.map((r, i) => (
            <div
              key={i}
              className="absolute top-1/2 left-1/2 rounded-full border will-change-transform"
              style={
                {
                  width: r.size,
                  height: r.size,
                  zIndex: rings.length - i,
                  // Fills stack toward the middle, so each is faint: the centre ends up around 10% ink.
                  background: withAlpha(ink, 0.018 * r.alpha * k),
                  borderColor: withAlpha(ink, 0.2 * r.alpha * k),
                  boxShadow: `0 8px 24px -14px ${withAlpha(ink, 0.12 * r.alpha * k)}`,
                  transform: "translate(-50%, -50%)",
                  animationName: "su-ripple",
                  animationDuration: `${dur.toFixed(2)}s`,
                  animationTimingFunction: "var(--su-ease-inout, cubic-bezier(.65,0,.35,1))",
                  animationIterationCount: "infinite",
                  animationDelay: `${(r.delay / Math.max(0.05, s)).toFixed(2)}s`,
                  animationPlayState: s === 0 ? "paused" : undefined,
                } as CSSProperties
              }
            />
          ))}
        </div>
      }
    >
      {children}
    </BackgroundFrame>
  );
}

export default Ripple;
