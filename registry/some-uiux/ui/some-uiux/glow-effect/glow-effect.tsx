"use client";
/** @registry name="glow-effect" type="ui" title="Glow Effect" description="A soft, blurred colour glow behind a button or card that rotates, pulses, breathes or flows, always or only on hover and focus. Transform and opacity only on a pre-blurred layer; pauses offscreen and in hidden tabs; a still glow with reduced motion." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/glow-effect.tsx @120f64f.

/**
 * GlowEffect: a blurred glow of colour behind an element. Put it first inside a `relative isolate` wrapper (or any
 * relative element with a stacking context) and the element after it: the glow takes the wrapper's radius, sits
 * behind everything else in it and bleeds out past its edges by the blur.
 *
 * Motion is transform and opacity only, on a layer that is blurred once: "rotate" turns a conic gradient,
 * "pulse" and "breathe" scale it (pulse also fades), "flow" slides a wide gradient sideways. The animation pauses
 * offscreen and in hidden tabs; with reduced motion the glow is still. `trigger="hover"` shows it only while the
 * wrapper is hovered or holds focus.
 */
import { useRef, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "../illustrations/use-in-view";

export type GlowMode = "rotate" | "pulse" | "breathe" | "flow" | "static";

/** Our accent and three agent colours, in a loop. */
export const GLOW_COLORS = ["var(--su-accent, #6366f1)", "#0ea5e9", "#14b8a6", "#ec4899"];

const BLUR = { soft: 8, medium: 16, strong: 28 } as const;
export type GlowBlur = keyof typeof BLUR | number;

/** The paint of the glow for a mode: a conic loop for rotate, a soft radial for pulse and breathe, a wide strip for flow. */
export function glowBackground(mode: GlowMode, colors: string[]): string {
  const list = colors.length ? colors : GLOW_COLORS;
  const loop = [...list, list[0]].join(", ");
  if (mode === "rotate") return `conic-gradient(from 0deg, ${loop})`;
  if (mode === "flow") return `linear-gradient(90deg, ${loop}, ${list.slice(1).join(", ")}, ${list[0]})`;
  return `linear-gradient(135deg, ${list.join(", ")})`;
}

export interface GlowEffectProps {
  /** How it moves. Default "rotate". */
  mode?: GlowMode;
  /** Two or more CSS colours. Default GLOW_COLORS. */
  colors?: string[];
  /** Blur radius: soft 8, medium 16, strong 28, or px. Default "medium". */
  blur?: GlowBlur;
  /** Scale of the glow against the wrapper; above 1 it spreads further. Default 1. */
  scale?: number;
  /** Seconds per loop. Default 6 (rotate, flow) or 3 (pulse, breathe). */
  duration?: number;
  /** 0..1 strength. Default 0.7 on light themes, 0.8 on dark. */
  intensity?: number;
  /** "always" (default) or "hover": only while the wrapper is hovered or holds focus. */
  trigger?: "always" | "hover";
  /** Hold the glow still. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function GlowEffect({ mode = "rotate", colors = GLOW_COLORS, blur = "medium", scale = 1, duration, intensity, trigger = "always", paused, className, style }: GlowEffectProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { live } = useLive(ref, paused);
  const px = typeof blur === "number" ? Math.max(0, blur) : BLUR[blur];
  const vars = {
    "--su-glow-dur": `${duration ?? (mode === "pulse" || mode === "breathe" ? 3 : 6)}s`,
    "--su-glow-scale": scale,
    ...(intensity === undefined ? null : { "--su-glow-o": Math.min(1, Math.max(0, intensity)) }),
    filter: `blur(${px}px)`,
    ...style,
  } as CSSProperties;

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="glow-effect"
      data-su-glow={mode}
      data-trigger={trigger}
      data-live={live ? "true" : "false"}
      className={cn("pointer-events-none absolute inset-0 -z-10 rounded-[inherit]", className)}
      style={vars}
    >
      {/* Clipped to the wrapper's shape before the blur, so the glow keeps the element's outline. */}
      <span data-su-glow-clip="" className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <span data-su-glow-paint="" style={{ background: glowBackground(mode, colors) }} />
      </span>
    </span>
  );
}

export default GlowEffect;
