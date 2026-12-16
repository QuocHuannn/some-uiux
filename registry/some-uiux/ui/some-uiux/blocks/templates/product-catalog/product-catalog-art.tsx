/** @registry part-of="template-product-catalog" */
/**
 * Drawn stand-ins for product photos: one flat picture per kind of product, tinted with the product's colour on a
 * muted backdrop. Swap ProductPicture for your own <img> when you have photos.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { ProductArt } from "./product-catalog-data";

const SHAPES: Record<ProductArt, ReactNode> = {
  notebook: (
    <>
      <rect x="38" y="16" width="46" height="60" rx="3" className="fill-[var(--su-art)]" />
      <rect x="38" y="16" width="7" height="60" className="fill-black/15" />
      <rect x="76" y="16" width="3" height="66" className="fill-[color-mix(in_srgb,var(--su-art)_60%,black)]" />
      <rect x="52" y="30" width="22" height="9" rx="1.5" className="fill-white/85" />
    </>
  ),
  pen: (
    <>
      <g transform="rotate(-32 60 46)">
        <rect x="22" y="41" width="58" height="10" rx="5" className="fill-[var(--su-art)]" />
        <path d="M80 41 L96 46 L80 51 Z" className="fill-[color-mix(in_srgb,var(--su-art)_55%,white)]" />
        <rect x="30" y="38" width="22" height="3" rx="1.5" className="fill-[color-mix(in_srgb,var(--su-art)_60%,black)]" />
      </g>
    </>
  ),
  ink: (
    <>
      <rect x="45" y="20" width="30" height="12" rx="2" className="fill-zinc-800 dark:fill-zinc-300" />
      <path d="M40 34 h40 v36 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 z" className="fill-[var(--su-art)]" />
      <rect x="47" y="46" width="26" height="14" rx="2" className="fill-white/85" />
    </>
  ),
  tape: (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={42 + i * 18} cy={46 + (i % 2) * 8} r="15" className={i === 1 ? "fill-[var(--su-art)]" : "fill-[color-mix(in_srgb,var(--su-art)_55%,white)]"} />
          <circle cx={42 + i * 18} cy={46 + (i % 2) * 8} r="6" className="fill-[var(--su-bg)]" />
        </g>
      ))}
    </>
  ),
  pad: (
    <>
      <rect x="20" y="30" width="80" height="40" rx="4" className="fill-[var(--su-art)]" />
      <rect x="26" y="36" width="30" height="20" rx="2" className="fill-white/75" />
      <rect x="64" y="40" width="28" height="4" rx="2" className="fill-black/20" />
    </>
  ),
  pencils: (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={34 + i * 11} y="22" width="8" height="46" className={i % 2 ? "fill-[var(--su-art)]" : "fill-[color-mix(in_srgb,var(--su-art)_70%,white)]"} />
          <path d={`M${34 + i * 11} 68 L${38 + i * 11} 78 L${42 + i * 11} 68 Z`} className="fill-amber-200 dark:fill-amber-300" />
        </g>
      ))}
    </>
  ),
  roll: (
    <>
      <rect x="22" y="28" width="76" height="40" rx="6" className="fill-[var(--su-art)]" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={30 + i * 11} y="22" width="5" height="22" rx="2.5" className="fill-[color-mix(in_srgb,var(--su-art)_45%,white)]" />
      ))}
      <rect x="22" y="50" width="76" height="3" className="fill-black/20" />
    </>
  ),
  cards: (
    <>
      <rect x="30" y="26" width="44" height="34" rx="2" transform="rotate(-8 52 43)" className="fill-[color-mix(in_srgb,var(--su-art)_35%,white)]" />
      <rect x="44" y="34" width="44" height="34" rx="2" className="fill-[var(--su-art)]" />
      <circle cx="66" cy="51" r="7" className="fill-white/80" />
    </>
  ),
};

/** The drawn picture of a product. Give it the product's name as `label`, or leave it decorative. */
export function ProductPicture({ art, tint, label, className }: { art: ProductArt; tint: string; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("block h-auto w-full [--su-bg:var(--muted)]", className)} style={{ "--su-art": tint } as CSSProperties}>
      <rect width="120" height="90" className="fill-[var(--su-bg)]" />
      <ellipse cx="60" cy="82" rx="34" ry="4" className="fill-black/10 dark:fill-black/30" />
      {SHAPES[art]}
    </svg>
  );
}
