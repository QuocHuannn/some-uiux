/** @registry name="progressive-blur" type="ui" title="Progressive Blur" description="A blur that grows toward one edge of a scroll area, image or panel, so content fades out under a header, a caption or the end of a list instead of being cut. Stacked backdrop-filter layers with stepped masks, an optional tint into the surface colour, any side. Static, no motion; the tint alone remains where backdrop-filter is missing." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/progressive-blur.tsx @2ef6969
// and ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/progressive-blur.tsx @120f64f.

/**
 * ProgressiveBlur: an overlay that blurs what is under it more and more toward one edge. Place it inside a
 * `relative` element, over the content (a scroll area's wrapper, an image card); it is absolutely positioned
 * against `side` and `size` deep.
 *
 * Each layer blurs twice as much as the one before and is masked to a band that overlaps its neighbours, so the
 * blur ramps up without visible steps. `tint` adds a gradient into the surface colour (or any colour) on top,
 * which also keeps text over it readable. Where backdrop-filter is not supported the tint alone remains. There is
 * no motion: fade it with opacity if it should appear on hover.
 */
import type { CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type BlurSide = "top" | "bottom" | "left" | "right";

/* ── Pure helpers (exported for tests) ── */

/** Blur per layer in px, doubling up to `strength` at the edge: strength 16, 5 layers → 1, 2, 4, 8, 16. */
export function blurSteps(strength: number, layers: number): number[] {
  const n = Math.min(10, Math.max(2, Math.round(layers)));
  const max = Math.max(0, strength);
  return Array.from({ length: n }, (_, i) => +(max / 2 ** (n - 1 - i)).toFixed(3));
}

/** The mask of layer i of n: a band that rises, holds and falls; the last one holds to the edge. Along `to`. */
export function bandMask(i: number, n: number, to: string): string {
  const s = 100 / (n + 1);
  const at = (k: number) => `${Math.min(100, +(k * s).toFixed(2))}%`;
  const last = i === n - 1;
  return last
    ? `linear-gradient(${to}, transparent ${at(i)}, #000 ${at(i + 1)})`
    : `linear-gradient(${to}, transparent ${at(i)}, #000 ${at(i + 1)}, #000 ${at(i + 2)}, transparent ${at(i + 3)})`;
}

const TO: Record<BlurSide, string> = { top: "to top", bottom: "to bottom", left: "to left", right: "to right" };
const PLACE: Record<BlurSide, string> = {
  top: "inset-x-0 top-0",
  bottom: "inset-x-0 bottom-0",
  left: "inset-y-0 left-0",
  right: "inset-y-0 right-0",
};

export interface ProgressiveBlurProps {
  /** The edge the blur grows toward. Default "bottom". */
  side?: BlurSide;
  /** Depth of the blurred band: any CSS length. Default "33%". */
  size?: string;
  /** Blur at the edge, in px. Default 12. */
  strength?: number;
  /** Number of stacked layers, 2 to 10. More is smoother and costs more. Default 5. */
  layers?: number;
  /** A gradient into a colour on top of the blur: true for the surface colour (--background), or any CSS colour. Default false. */
  tint?: boolean | string;
  className?: string;
  style?: CSSProperties;
}

export function ProgressiveBlur({ side = "bottom", size = "33%", strength = 12, layers = 5, tint = false, className, style }: ProgressiveBlurProps) {
  const steps = blurSteps(strength, layers);
  const to = TO[side];
  const vertical = side === "top" || side === "bottom";
  const tintColor = tint === true ? "var(--background)" : tint || null;

  return (
    <div
      aria-hidden="true"
      data-slot="progressive-blur"
      data-su-progressive-blur={side}
      className={cn("pointer-events-none absolute", PLACE[side], className)}
      style={{ [vertical ? "height" : "width"]: size, ...style }}
    >
      {steps.map((px, i) => {
        const mask = bandMask(i, steps.length, to);
        return (
          <div
            key={i}
            data-su-blur-layer=""
            className="absolute inset-0"
            style={{ backdropFilter: `blur(${px}px)`, WebkitBackdropFilter: `blur(${px}px)`, maskImage: mask, WebkitMaskImage: mask }}
          />
        );
      })}
      {tintColor && (
        <div
          data-su-blur-tint=""
          className="absolute inset-0"
          // Eased, so the tint is barely there at the start and solid only at the very edge.
          style={{
            background: `linear-gradient(${to}, transparent, color-mix(in oklab, ${tintColor} 18%, transparent) 35%, color-mix(in oklab, ${tintColor} 55%, transparent) 70%, ${tintColor})`,
          }}
        />
      )}
    </div>
  );
}

export default ProgressiveBlur;
