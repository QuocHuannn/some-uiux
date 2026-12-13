"use client";
/** @registry name="meteors" type="block" title="Meteors" description="Thin meteors streaking across the box at one angle, each on its own pace, behind your content. CSS transform and opacity only." */

/**
 * Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/meteors.tsx @2ef6969.
 *
 * Meteors: a small bright head with a fading tail, crossing the box along one direction. Each meteor enters from the
 * top or the side it comes from, so the whole box gets traffic, and travels far enough (in container units) to leave
 * it whatever its size. The layout is seeded (the same on server and client) and the shower is already under way on
 * the first frame (negative delays), so nothing pops in at mount.
 */

import { useMemo, useRef, type CSSProperties } from "react";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, mulberry32, speedScale, tokenColor, withAlpha, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface MeteorsProps extends BackgroundProps {
  /** Number of meteors at medium density. Default 20. */
  count?: number;
  /** Direction of travel in degrees from straight down: positive falls to the left, negative to the right. Default 55. */
  angle?: number;
  /** Shortest and longest crossing in seconds at speed 1. Default [3, 9]. */
  duration?: [number, number];
  /** Tail length in px. Default 64. */
  tail?: number;
  /** Seed for where the meteors start. Default 4. */
  seed?: number;
}

export interface Meteor {
  /** Start, in % of the width and height. */
  x: number;
  y: number;
  /** Seconds per crossing at speed 1. */
  duration: number;
  /** Where in its crossing the meteor starts, 0–1. */
  phase: number;
  /** Brightness, 0–1. */
  glow: number;
}

/**
 * Seeded meteors. A meteor falling left (angle > 0) enters over the top edge or the right edge; one falling right
 * enters over the top or the left, so the shower covers the box instead of leaving one corner empty.
 */
export function meteorField(count: number, angle = 55, duration: [number, number] = [3, 9], seed = 4): Meteor[] {
  const rng = mulberry32(seed * 40503 + 17);
  const n = Math.max(0, Math.round(count));
  const [lo, hi] = [Math.max(0.5, Math.min(...duration)), Math.max(0.5, ...duration)];
  const left = angle >= 0;
  return Array.from({ length: n }, () => {
    const side = rng() < 0.3;
    const x = side ? (left ? 100 + rng() * 10 : -10 + rng() * 10) : (left ? 10 : -5) + rng() * 95;
    const y = side ? rng() * 55 : -8 - rng() * 6;
    return { x, y, duration: lo + rng() * (hi - lo), phase: rng(), glow: 0.55 + rng() * 0.45 };
  });
}

/**
 * Meteors crossing the box behind your content. Size the box with className. Pauses offscreen, in hidden tabs and on
 * `paused`; reduced motion shows the meteors still, part way along their paths.
 */
export function Meteors({
  density,
  speed,
  color,
  mask = "radial",
  focus,
  intensity,
  paused,
  count = 20,
  angle = 55,
  duration = [3, 9],
  tail = 64,
  seed = 4,
  className,
  style,
  children,
}: MeteorsProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live } = useLive(root, paused);
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const ink = tokenColor(color);
  const [lo, hi] = duration;
  const meteors = useMemo(() => meteorField(count * densityScale(density), angle, [lo, hi], seed), [count, density, angle, lo, hi, seed]);
  // Rotate the element so its +x axis points along the travel: 90deg is straight down, more leans left.
  const rotate = 90 + Math.max(-80, Math.min(80, angle));

  return (
    <BackgroundFrame
      ref={root}
      name="meteors"
      live={live}
      mask={mask}
      focus={focus}
      className={className}
      style={style}
      layer={
        // Size containment makes the layer a query container, so the travel (cqmax) covers any box.
        <div className="absolute inset-0" style={{ containerType: "size" }}>
          {meteors.map((m, i) => {
            const dur = m.duration / Math.max(0.05, s);
            const a = Math.min(1, m.glow * k);
            return (
              <span
                key={i}
                className="absolute size-[2px] rounded-full will-change-transform"
                style={
                  {
                    left: `${m.x.toFixed(2)}%`,
                    top: `${m.y.toFixed(2)}%`,
                    background: withAlpha(ink, a),
                    boxShadow: `0 0 0 1px ${withAlpha(ink, 0.12 * a)}, 0 0 6px 1px ${withAlpha(ink, 0.35 * a)}`,
                    "--su-meteor-angle": `${rotate}deg`,
                    // The still frame (reduced motion): each meteor part way along its path.
                    transform: `rotate(var(--su-meteor-angle)) translateX(${(25 + m.phase * 50).toFixed(1)}cqmax)`,
                    opacity: 0.85,
                    animationName: "su-meteor",
                    animationDuration: `${dur.toFixed(2)}s`,
                    animationTimingFunction: "linear",
                    animationIterationCount: "infinite",
                    animationDelay: `${(-m.phase * dur).toFixed(2)}s`,
                    animationPlayState: s === 0 ? "paused" : undefined,
                  } as CSSProperties
                }
              >
                {/* The tail trails behind the head, brightest where it meets it. */}
                <span
                  className="absolute top-1/2 right-1/2 h-px -translate-y-1/2 rounded-full"
                  style={{ width: Math.max(8, tail), background: `linear-gradient(to left, ${withAlpha(ink, a * 0.9)}, transparent)` }}
                />
              </span>
            );
          })}
        </div>
      }
    >
      {children}
    </BackgroundFrame>
  );
}

export default Meteors;
