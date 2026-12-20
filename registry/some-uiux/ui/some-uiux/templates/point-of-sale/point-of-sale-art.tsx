/**
 * Drawn stand-ins for product photos on the Point of Sale: one flat picture per kind of product, tinted with the
 * product's colour on a muted backdrop. Swap PosPicture for your own <img> when you have photos.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { PosArt } from "./point-of-sale-data";

const LIGHT = "fill-[color-mix(in_srgb,var(--su-art)_45%,white)]";
const DARK = "fill-[color-mix(in_srgb,var(--su-art)_65%,black)]";
const CERAMIC = "fill-white dark:fill-zinc-200";
const RIM = "fill-zinc-200 dark:fill-zinc-400";

const SHAPES: Record<PosArt, ReactNode> = {
  cup: (
    <>
      <ellipse cx="60" cy="74" rx="34" ry="7" className={RIM} />
      <path d="M38 34h44l-4 30a8 8 0 0 1-8 7H50a8 8 0 0 1-8-7z" className={CERAMIC} />
      <path d="M82 40a9 9 0 0 1 0 18h-2l1-5a4 4 0 0 0 0-8h-1z" className={CERAMIC} />
      <ellipse cx="60" cy="34" rx="22" ry="5" className="fill-[var(--su-art)]" />
      <path d="M60 31.5c-3 0-5 1.2-5 2.5s2.2 2.4 5 2.4 5-1.1 5-2.4-2-2.5-5-2.5z" className={LIGHT} />
    </>
  ),
  iced: (
    <>
      <ellipse cx="60" cy="78" rx="22" ry="4" className="fill-black/10 dark:fill-black/30" />
      <path d="M44 22h32l-4 54H48z" className="fill-white/60 dark:fill-white/15" />
      <path d="M45.5 40h29l-2.6 36H48.1z" className="fill-[var(--su-art)]" />
      <rect x="50" y="34" width="9" height="9" rx="2" transform="rotate(-12 54 38)" className="fill-white/80" />
      <rect x="61" y="37" width="8" height="8" rx="2" transform="rotate(14 65 41)" className="fill-white/70" />
      <rect x="63" y="10" width="4" height="34" rx="2" transform="rotate(10 65 27)" className={DARK} />
    </>
  ),
  teacup: (
    <>
      <ellipse cx="60" cy="72" rx="36" ry="6" className={RIM} />
      <path d="M34 40h52a26 26 0 0 1-52 0z" className={CERAMIC} />
      <path d="M86 44a7 7 0 0 1 0 12h-4l2-4a3 3 0 0 0 0-4z" className={CERAMIC} />
      <ellipse cx="60" cy="40" rx="26" ry="5" className="fill-[var(--su-art)]" />
      <path d="M52 30c-2-4 2-6 0-10M62 30c-2-4 2-6 0-10" className="fill-none stroke-[var(--su-art)] opacity-40" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  pot: (
    <>
      <path d="M36 44a24 22 0 0 0 48 0z" className="fill-[var(--su-art)]" />
      <path d="M36 44h48v-2a24 12 0 0 0-48 0z" className={LIGHT} />
      <path d="M84 48c8-2 12-8 14-14" className="fill-none stroke-[var(--su-art)]" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 50c-6 0-9 4-9 8s3 8 9 8" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_65%,black)]" strokeWidth="4" strokeLinecap="round" />
      <rect x="55" y="24" width="10" height="7" rx="3" className={DARK} />
    </>
  ),
  croissant: (
    <>
      <path d="M22 60c6-16 22-26 38-26s32 10 38 26c-6 2-11-1-14-4-4 6-12 9-24 9s-20-3-24-9c-3 3-8 6-14 4z" className="fill-[var(--su-art)]" />
      <path d="M44 38c2 8 2 18-2 26M60 34v31M76 38c-2 8-2 18 2 26" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_60%,black)] opacity-50" strokeWidth="2" strokeLinecap="round" />
      <path d="M50 40c4-3 16-3 20 0" className="fill-none stroke-white/50" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  loaf: (
    <>
      <path d="M22 62c0-18 17-30 38-30s38 12 38 30c0 5-4 8-9 8H31c-5 0-9-3-9-8z" className="fill-[var(--su-art)]" />
      <path d="M38 46l10-8M54 46l10-8M70 46l10-8" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_40%,white)]" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  cookie: (
    <>
      <circle cx="60" cy="46" r="26" className="fill-[var(--su-art)]" />
      {[
        [50, 36],
        [68, 40],
        [56, 54],
        [72, 56],
        [45, 50],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 3} y={y - 3} width="6" height="6" rx="1.5" transform={`rotate(20 ${x} ${y})`} className="fill-[color-mix(in_srgb,var(--su-art)_35%,black)]" />
      ))}
      <circle cx="62" cy="30" r="1.4" className="fill-white/80" />
      <circle cx="48" cy="62" r="1.4" className="fill-white/80" />
    </>
  ),
  bun: (
    <>
      <path d="M30 60c0-16 13-28 30-28s30 12 30 28c0 6-5 10-11 10H41c-6 0-11-4-11-10z" className="fill-[var(--su-art)]" />
      <path d="M40 52c8-10 32-10 40 0M44 62c8-6 24-6 32 0" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_60%,black)] opacity-50" strokeWidth="3" strokeLinecap="round" />
      {[
        [50, 40],
        [60, 37],
        [70, 41],
        [56, 46],
        [66, 47],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" className="fill-white/90" />
      ))}
    </>
  ),
  muffin: (
    <>
      <path d="M40 50h40l-5 22H45z" className={LIGHT} />
      <path d="M46 50l2 22M54 50l1 22M62 50v22M70 50l-1 22" className="fill-none stroke-black/10" strokeWidth="1.5" />
      <path d="M34 52c0-14 12-24 26-24s26 10 26 24z" className="fill-[color-mix(in_srgb,var(--su-art)_35%,#d9a35a)]" />
      {[
        [48, 40],
        [62, 36],
        [72, 44],
        [56, 46],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" className="fill-[var(--su-art)]" />
      ))}
    </>
  ),
  beans: (
    <>
      <path d="M40 22h40l4 52H36z" className="fill-[var(--su-art)]" />
      <path d="M40 22h40v6H40z" className={DARK} />
      <rect x="46" y="38" width="28" height="20" rx="3" className="fill-white/90 dark:fill-white/85" />
      <ellipse cx="60" cy="48" rx="5" ry="7" transform="rotate(25 60 48)" className={DARK} />
      <path d="M57.5 43c2 3 3 7 5 10" className="fill-none stroke-white/90" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  mug: (
    <>
      <path d="M38 28h40v40a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" className="fill-[var(--su-art)]" />
      <path d="M78 36h4a9 9 0 0 1 0 18h-4v-5h4a4 4 0 0 0 0-8h-4z" className="fill-[var(--su-art)]" />
      <path d="M38 28h40v10H38z" className={LIGHT} />
      <path d="M38 38c6 3 10-1 14 2s8-1 12 2 10-1 14 1" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_45%,white)]" strokeWidth="3" />
    </>
  ),
  bottle: (
    <>
      <rect x="53" y="12" width="14" height="8" rx="2" className="fill-zinc-700 dark:fill-zinc-300" />
      <path d="M54 20h12v8c6 4 8 8 8 14v30a4 4 0 0 1-4 4H50a4 4 0 0 1-4-4V42c0-6 2-10 8-14z" className="fill-[var(--su-art)]" />
      <rect x="49" y="46" width="22" height="18" rx="2" className="fill-[#efe6d6]" />
      <path d="M53 52h14M53 57h9" className="fill-none stroke-[color-mix(in_srgb,var(--su-art)_80%,black)]" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  filters: (
    <>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${32 + i * 6} ${26 + i * 6}h${52 - i * 2}l-12 ${40 - i * 4}H${44 + i * 6}z`} className={i === 2 ? "fill-[var(--su-art)]" : i === 1 ? LIGHT : "fill-[color-mix(in_srgb,var(--su-art)_70%,white)]"} />
      ))}
      <path d="M48 40h26" className="fill-none stroke-black/10" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
};

/** The drawn picture of a product. Give it the product's name as `label`, or leave it decorative. */
export function PosPicture({ art, tint, label, className }: { art: PosArt; tint: string; label?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 90"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block h-auto w-full [--su-bg:var(--muted)]", className)}
      style={{ "--su-art": tint } as CSSProperties}
    >
      <rect width="120" height="90" className="fill-[var(--su-bg)]" />
      <ellipse cx="60" cy="80" rx="36" ry="4" className="fill-black/8 dark:fill-black/30" />
      {SHAPES[art]}
    </svg>
  );
}
