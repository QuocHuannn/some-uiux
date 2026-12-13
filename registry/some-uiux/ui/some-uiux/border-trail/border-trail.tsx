"use client";
/** @registry name="border-trail" type="ui" title="Border Trail" description="A short trail of light that runs along an element's border at a steady speed, round the corners, for work in progress: a field while an answer streams, a card while it syncs. CSS motion path on the measured border, masked to the ring; pauses offscreen and in hidden tabs, fades in and out with `active`, and becomes a still tinted ring with reduced motion." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/border-trail.tsx @120f64f.

/**
 * BorderTrail: a short trail of light that runs round its host's border. Drop it inside any `relative` element;
 * it takes the host's radius, sits on the host's border and paints only that ring, so the content is untouched.
 *
 * The trail is one element moved along a rounded-rectangle `offset-path` drawn from the measured ring (a
 * ResizeObserver redraws it when the host resizes), so it keeps a steady speed on long edges and turns round
 * the corners, unlike a rotating gradient. It is a gradient from transparent to the colour, rotated to the path,
 * so it reads as a head with a fading tail. The CSS animation pauses offscreen and in hidden tabs. With reduced
 * motion, or before the path is measured, the trail is hidden and the ring is a still tint of the colour.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "../illustrations/use-in-view";

/* ── Pure helpers (exported for tests) ── */

/**
 * A clockwise rounded rectangle starting at the top-left straight edge, inset by `inset` on every side:
 * the centre line of a ring of width 2 × inset in a w × h box with corner radius r.
 */
export function roundedRectPath(w: number, h: number, r: number, inset = 0): string {
  const x0 = inset;
  const y0 = inset;
  const x1 = Math.max(x0, w - inset);
  const y1 = Math.max(y0, h - inset);
  const rr = Math.max(0, Math.min(r - inset, (x1 - x0) / 2, (y1 - y0) / 2));
  const f = (n: number) => +n.toFixed(2);
  if (rr === 0) return `path("M ${f(x0)} ${f(y0)} H ${f(x1)} V ${f(y1)} H ${f(x0)} Z")`;
  return (
    `path("M ${f(x0 + rr)} ${f(y0)} H ${f(x1 - rr)} A ${f(rr)} ${f(rr)} 0 0 1 ${f(x1)} ${f(y0 + rr)} ` +
    `V ${f(y1 - rr)} A ${f(rr)} ${f(rr)} 0 0 1 ${f(x1 - rr)} ${f(y1)} H ${f(x0 + rr)} ` +
    `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x0)} ${f(y1 - rr)} V ${f(y0 + rr)} A ${f(rr)} ${f(rr)} 0 0 1 ${f(x0 + rr)} ${f(y0)} Z")`
  );
}

/** Seconds per lap for a steady `speed` in px per second round a w × h box. */
export function lapSeconds(w: number, h: number, speed: number): number {
  return Math.max(0.5, (2 * (w + h)) / Math.max(1, speed));
}

/** 1, 2 or 3; anything else is clamped. */
export const trailWidth = (w: number) => Math.min(3, Math.max(1, Math.round(w)));

/** The default colour: our accent, lighter on dark themes. Override with --su-trail. */
export const TRAIL_COLOR = "var(--su-trail, var(--su-bt-accent))";

/* ── Component ── */

export interface BorderTrailProps {
  /** Show the trail. Turning it off fades it out; use it for "while working". Default true. */
  active?: boolean;
  /** Length of the trail along the border, in px. Default 96. */
  size?: number;
  /** Steady speed in px per second. Default 160. */
  speed?: number;
  /** Seconds per lap. Wins over `speed`. */
  duration?: number;
  /** Ring width in px: 1, 2 or 3. Default 1. */
  width?: number;
  /** Trail colour. Default our accent (override with --su-trail). */
  color?: string;
  /** Opacity of the still ring shown with reduced motion, 0..1. Default 0.55. */
  still?: number;
  /** The host's border width, which the ring sits on top of. Use 0 inside an overflow-hidden host. Default 1. */
  hostBorder?: number;
  /** Hold the trail where it is. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function BorderTrail({ active = true, size = 96, speed = 160, duration, width = 1, color = TRAIL_COLOR, still = 0.55, hostBorder = 1, paused, className, style }: BorderTrailProps) {
  const ring = useRef<HTMLSpanElement>(null);
  const { live } = useLive(ring, paused);
  const [box, setBox] = useState<{ w: number; h: number; r: number } | null>(null);
  const w = trailWidth(width);

  // Measure the ring (layout px, so CSS zoom and scale transforms do not skew it) and redraw on resize.
  useLayoutEffect(() => {
    const el = ring.current;
    if (!el) return;
    const measure = () => {
      const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const next = { w: el.offsetWidth, h: el.offsetHeight, r };
      setBox((b) => (b && b.w === next.w && b.h === next.h && b.r === next.r ? b : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ready = !!box && box.w > 0 && box.h > 0;
  const lap = duration ?? (box ? lapSeconds(box.w, box.h, speed) : 6);
  const vars = {
    "--su-bt-color": color,
    "--su-bt-still": Math.min(1, Math.max(0, still)),
    "--su-bt-dur": `${lap.toFixed(2)}s`,
    inset: -Math.max(0, hostBorder),
    padding: w,
    zIndex: 1,
    ...style,
  } as CSSProperties;

  return (
    <span
      ref={ring}
      aria-hidden="true"
      data-slot="border-trail"
      data-su-border-trail=""
      data-active={active ? "true" : "false"}
      data-live={live ? "true" : "false"}
      data-ready={ready ? "true" : "false"}
      className={cn("pointer-events-none absolute overflow-hidden rounded-[inherit]", className)}
      style={vars}
    >
      <span
        data-su-border-trail-head=""
        className="absolute top-0 left-0"
        style={{
          width: size,
          // Square, so it still covers the ring while it turns a corner; the mask keeps only the ring.
          height: size,
          offsetPath: ready && box ? roundedRectPath(box.w, box.h, box.r, w / 2) : undefined,
          // Rotated to the path: transparent tail behind, the colour at the head.
          background: `linear-gradient(to right, transparent, color-mix(in oklab, ${color} 55%, transparent) 60%, ${color})`,
        }}
      />
    </span>
  );
}

export default BorderTrail;
