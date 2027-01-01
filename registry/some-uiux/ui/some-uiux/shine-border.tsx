"use client";
/** @registry name="shine-border" type="ui" title="Shine Border" description="A sheen that travels around an element's border, for the one thing a view most wants chosen. CSS only: an @property angle turns a conic-gradient masked to the border ring. Continuous, hover or once modes; pauses offscreen; still gradient border with reduced motion or without @property." */

/**
 * ShineBorder: a sheen that travels around an element's border. Drop it inside any `relative` element
 * (a Card, a plan, a list row); it takes the host's radius and paints only the border ring.
 *
 * CSS-only motion: an @property-registered angle turns a conic-gradient, and a mask composite keeps it to
 * the ring, so the content underneath is never touched and there are no blur layers. JS only pauses it
 * offscreen and in hidden tabs. Without @property support, and with reduced motion, it is a still,
 * subtle gradient border.
 *
 * Use it for one emphasis per view: the featured plan, the recommended option, an upgrade card.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AGENT_PALETTE } from "@/lib/some-uiux/status";
import { useLive } from "./illustrations/use-in-view";

export type ShineMode = "continuous" | "hover" | "once";

/** The accent: your --su-shine, else our indigo (a lighter shade on dark themes, so a 1px ring still reads). */
export const SHINE_ACCENT = ["var(--su-shine, var(--susb-accent))"];
/** Three agent colours for a multi-stop sheen. */
export const SHINE_AGENTS = AGENT_PALETTE.slice(0, 3);

/**
 * The travelling sheen: transparent everywhere except an `arc`-degree band whose colours rise and fall
 * evenly, so neither edge is a hard cut. Rotated by --susb-angle.
 */
export function shineGradient(colors: string[], arc = 100) {
  const list = colors.length ? colors : SHINE_ACCENT;
  const a = Math.min(300, Math.max(20, arc));
  const start = 360 - a;
  const stops = list.map((c, i) => `${c} ${+(start + (a * (i + 1)) / (list.length + 1)).toFixed(1)}deg`);
  return `conic-gradient(from var(--susb-angle), transparent 0deg ${start}deg, ${stops.join(", ")}, transparent 360deg)`;
}

/** The still version (no @property, or reduced motion): a soft diagonal ring in the same colours. */
export function shineStatic(colors: string[]) {
  const list = colors.length ? colors : SHINE_ACCENT;
  const mix = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
  const first = list[0] ?? "";
  const last = list[list.length - 1] ?? first;
  return `linear-gradient(135deg, ${mix(first, 90)}, ${mix(last, 15)} 45%, ${mix(last, 15)} 55%, ${mix(first, 90)})`;
}

/** 1, 2 or 3; anything else is clamped. */
export const shineWidth = (w: number) => Math.min(3, Math.max(1, Math.round(w)));

/** Whether the browser can animate a registered custom property. False on the server. */
export function supportsShine() {
  return typeof CSS !== "undefined" && typeof (CSS as { registerProperty?: unknown }).registerProperty === "function";
}

const CSS_TEXT = `
@property --susb-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes susb-spin { to { --susb-angle: 360deg; } }
@keyframes susb-fade { 0%, 70% { opacity: var(--susb-o); } 100% { opacity: var(--susb-rest); } }
[data-su-shine] {
  --susb-accent: var(--su-accent, #6366f1);
  background: var(--susb-bg);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: var(--susb-o);
  animation: susb-spin var(--susb-dur) linear infinite;
}
[data-su-shine][data-mode="hover"] { opacity: var(--susb-rest); animation-play-state: paused; transition: opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)); }
:hover > [data-su-shine][data-mode="hover"], :focus-visible > [data-su-shine][data-mode="hover"], :focus-within > [data-su-shine][data-mode="hover"] { opacity: var(--susb-o); animation-play-state: running; }
[data-su-shine][data-mode="once"] { animation: susb-spin var(--susb-dur) var(--su-ease-out,cubic-bezier(.22,1,.36,1)) 1 both, susb-fade var(--susb-dur) var(--su-ease-out,cubic-bezier(.22,1,.36,1)) 1 both; }
[data-su-shine][data-live="false"] { animation-play-state: paused; }
[data-su-shine][data-static="true"] { background: var(--susb-still); animation: none; opacity: var(--susb-o); }
.dark [data-su-shine], [data-theme="dark"] [data-su-shine] { --susb-accent: var(--su-accent, #a5b4fc); }
@media (prefers-reduced-motion: reduce) {
  [data-su-shine] { background: var(--susb-still); animation: none !important; transition: none; opacity: var(--susb-o); }
}
/* In a PDF the mask does not hold, and the sheen would fill the whole host. */
@media print { [data-su-shine] { display: none; } }
`;

export interface ShineBorderProps {
  /** "hover" (default) runs while the host is hovered or focused; "continuous" loops forever, so opt in for the one thing that must be chosen; "once" makes one lap on mount, then fades. */
  mode?: ShineMode;
  /** Ring width in px: 1, 2 or 3. Default 1. */
  width?: number;
  /** Seconds per lap. Default 6 (continuous, hover) or 1.6 (once). */
  duration?: number;
  /** Sheen colours: SHINE_ACCENT (default), SHINE_AGENTS, or your own 1-3 CSS colours. */
  colors?: string[];
  /** Length of the sheen in degrees of the lap. Default 100. */
  arc?: number;
  /** 0-1: how strong the sheen is. Default 1. */
  intensity?: number;
  /** Opacity left after "once" and at rest in "hover" (0 = only the host's own border). Default 0. */
  rest?: number;
  /** The host's border width, which the ring sits on top of. Use 0 inside an overflow-hidden host. Default 1. */
  hostBorder?: number;
  /** Change it to replay a "once" lap. */
  replayKey?: string | number;
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ShineBorder({
  mode = "hover",
  width = 1,
  duration,
  colors = SHINE_ACCENT,
  arc = 100,
  intensity = 1,
  rest = 0,
  hostBorder = 1,
  replayKey,
  paused,
  className,
  style,
}: ShineBorderProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { live } = useLive(ref, paused);
  // Server and first paint assume support; the still ring only replaces it where @property is missing.
  const [still, setStill] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- support is checked after mount so the server and first client render agree
  useEffect(() => setStill(!supportsShine()), []);
  const vars = {
    "--susb-bg": shineGradient(colors, arc),
    "--susb-still": shineStatic(colors),
    "--susb-dur": `${duration ?? (mode === "once" ? 1.6 : 6)}s`,
    "--susb-o": Math.min(1, Math.max(0, intensity)),
    "--susb-rest": Math.min(1, Math.max(0, rest)),
  } as CSSProperties;
  return (
    <>
      <style href="knsb" precedence="default">
        {CSS_TEXT}
      </style>
      <span
        key={replayKey}
        ref={ref}
        aria-hidden="true"
        data-slot="shine-border"
        data-su-shine=""
        data-mode={mode}
        data-live={live}
        data-static={still || undefined}
        className={cn("pointer-events-none absolute rounded-[inherit]", className)}
        style={{ ...vars, inset: -Math.max(0, hostBorder), padding: shineWidth(width), zIndex: 1, ...style }}
      />
    </>
  );
}
