"use client";
/** @registry name="magic-card" type="ui" title="Magic Card" description="A card whose border lights up under the pointer, with a soft fill light behind its content. The light follows with a light ease, fades in on hover and out on leave, and keyboard focus inside the card lights the focused control. Border, fill or both; accent or your own colours. Transform and opacity only; off on touch, still with reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/magic-card.tsx @2ef6969.

/**
 * MagicCard: a card with a light under the pointer. The light paints the border ring (a gradient between two
 * colours) and, behind the content, a soft fill. Both are the same round light moved with a transform, so the
 * border never changes its layout and the content is never washed over.
 *
 * It uses Spotlight's `usePointerLight`: one rAF loop while the light moves or fades, focus-visible inside the
 * card lights the focused control, touch leaves it off, reduced motion places it once without a fade.
 */
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { lightGradient, usePointerLight } from "../spotlight/spotlight";

export type MagicGlow = "both" | "border" | "fill";

/** The ring colours: our accent into pink. Override with --su-magic-from / --su-magic-to, or pass `colors`. */
export const MAGIC_COLORS: [string, string] = ["var(--su-magic-from, var(--su-mc-from))", "var(--su-magic-to, var(--su-mc-to))"];

/** A two-colour round light that fades out at its edge: the ring gradient. */
export function ringGradient([from, to]: [string, string]) {
  return `radial-gradient(circle closest-side, ${from} 0%, ${to} 45%, color-mix(in oklab, ${to} 40%, transparent) 72%, transparent 100%)`;
}

export interface MagicCardProps {
  children?: ReactNode;
  /** Which light to show: the border ring, the fill behind the content, or both. Default "both". */
  glow?: MagicGlow;
  /** Diameter of the light in px. Default 320. */
  size?: number;
  /** The two ring colours, centre to edge. Default MAGIC_COLORS (accent into pink). */
  colors?: [string, string];
  /** The fill light's colour; its alpha sets the strength. Default a faint accent. */
  fillColor?: string;
  /** Ring width in px: 1 or 2. Default 1. */
  width?: number;
  /** Share of the way to the pointer covered per frame, 0..1. Default 0.2. */
  follow?: number;
  /** Turn the light off. */
  disabled?: boolean;
  /** The card: radius, padding, surface. Default "rounded-2xl border bg-card p-6". */
  className?: string;
  style?: CSSProperties;
}

export function MagicCard({ children, glow = "both", size = 320, colors = MAGIC_COLORS, fillColor = "var(--su-mc-fill)", width = 1, follow = 0.2, disabled, className, style }: MagicCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const ringBlob = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const fillBlob = useRef<HTMLSpanElement>(null);
  const sizeRef = useRef(size);
  useLayoutEffect(() => {
    sizeRef.current = size;
  });

  usePointerLight(
    root,
    ({ x, y, o }) => {
      const s = sizeRef.current;
      const t = `translate3d(${(x - s / 2).toFixed(1)}px, ${(y - s / 2).toFixed(1)}px, 0)`;
      const a = o.toFixed(3);
      if (ring.current) ring.current.style.opacity = a;
      if (fill.current) fill.current.style.opacity = a;
      if (ringBlob.current) ringBlob.current.style.transform = t;
      if (fillBlob.current) fillBlob.current.style.transform = t;
    },
    { follow, disabled },
  );

  const w = Math.min(2, Math.max(1, Math.round(width)));
  const blob = "absolute top-0 left-0 rounded-full will-change-transform";

  return (
    <div ref={root} data-slot="magic-card" data-su-magic-card="" className={cn("relative isolate rounded-2xl border bg-card p-6 text-card-foreground", className)} style={style}>
      {glow !== "border" && (
        <span ref={fill} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" style={{ opacity: 0 }}>
          <span ref={fillBlob} className={blob} style={{ width: size, height: size, background: lightGradient(fillColor) }} />
        </span>
      )}
      {children}
      {glow !== "fill" && (
        // The ring sits on the card's 1px border: the box grows by the border and a mask keeps only its padding.
        <span
          ref={ring}
          aria-hidden="true"
          data-su-magic-ring=""
          className="pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit]"
          style={{ opacity: 0, padding: w }}
        >
          <span ref={ringBlob} className={blob} style={{ width: size, height: size, background: ringGradient(colors) }} />
        </span>
      )}
    </div>
  );
}

export default MagicCard;
