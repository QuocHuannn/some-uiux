"use client";
/** Glyphs and the generated pictures of the AI CMS template. No external images. */
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { MediaAsset } from "./ai-cms-utils";

export const glyph = (d: string, strokeWidth = 1.5): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export const ICON = {
  posts: glyph("M4 2.5h5.5L12.5 5.5V13a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5zM9 2.5V6h3.5M6 8.5h4M6 11h4"),
  media: glyph("M2.5 4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1zM2.5 11l3-3 2.5 2.5L10 8.5l3.5 3.5M10.5 6.2h.01"),
  image: glyph("M2.5 4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1zM2.5 10.5l3-2.5 3 2.5 2-1.5 3 2.5"),
  search: glyph("M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3", 1.6),
  plus: glyph("M8 3v10M3 8h10", 1.7),
  back: glyph("M9.5 3.5 5 8l4.5 4.5", 1.7),
  close: glyph("M4 4l8 8M12 4l-8 8", 1.6),
  history: glyph("M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5M8 5v3l2 1.5"),
  bold: glyph("M4.5 3h4a2.5 2.5 0 0 1 0 5h-4zM4.5 8h4.8a2.5 2.5 0 0 1 0 5H4.5z", 1.7),
  italic: glyph("M10 3H6.5M9.5 13H6M8.8 3 7.2 13", 1.6),
  heading: glyph("M4 3v10M12 3v10M4 8h8", 1.6),
  list: glyph("M6 4.5h7M6 8h7M6 11.5h7M3 4.5h.01M3 8h.01M3 11.5h.01", 1.7),
  quote: glyph("M4 6.5h2.5V9c0 1.5-.8 2.3-2 2.5M9.5 6.5H12V9c0 1.5-.8 2.3-2 2.5", 1.6),
  link: glyph("M6.5 9.5l3-3M7 4.8 8.2 3.6a2.5 2.5 0 0 1 3.5 3.5L10.6 8.3M9 11.2l-1.2 1.2a2.5 2.5 0 0 1-3.5-3.5l1.1-1.1"),
  check: glyph("M3.5 8.5 6.5 11.5 12.5 4.5", 1.8),
  warn: glyph("M8 5v3.5M8 11h.01", 2),
  cross: glyph("M5.5 5.5l5 5M10.5 5.5l-5 5", 1.8),
  calendar: glyph("M3 4.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 7h10M5.5 2.5v2M10.5 2.5v2"),
  archive: glyph("M2.5 3.5h11v3h-11zM3.5 6.5V12a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V6.5M6.5 9h3"),
  send: glyph("M3 8h9M8.5 4.5 12 8l-3.5 3.5", 1.7),
};

/** The AI mark: an eight-armed asterisk. */
export const Sparkle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
    <path d="M8 2v3.2M8 10.8V14M2 8h3.2M10.8 8H14M3.8 3.8l2.2 2.2M10 10l2.2 2.2M12.2 3.8 10 6M6 10l-2.2 2.2" />
  </svg>
);

/** A generated picture: a two-colour gradient and a motif, sized by its parent. */
export function AssetArt({ asset, className }: { asset: MediaAsset; className?: string }) {
  const id = useId().replace(/:/g, "");
  if (asset.src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset.src} alt={asset.alt ?? ""} className={cn("size-full object-cover", className)} />;
  }
  const art = asset.art ?? { from: "#d4d4d8", to: "#71717a" };
  return (
    <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn("size-full", className)}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={art.from} />
          <stop offset="1" stopColor={art.to} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#g${id})`} />
      {art.motif === "hills" && (
        <>
          <circle cx="88" cy="34" r="12" fill="#fff" opacity=".35" />
          <path d="M0 86 C26 66 46 72 64 82 S100 70 120 78 V120 H0z" fill="#000" opacity=".14" />
          <path d="M0 100 C30 88 60 96 120 90 V120 H0z" fill="#000" opacity=".18" />
        </>
      )}
      {art.motif === "circle" && (
        <>
          <circle cx="60" cy="62" r="30" fill="#fff" opacity=".22" />
          <circle cx="72" cy="50" r="16" fill="#fff" opacity=".2" />
        </>
      )}
      {art.motif === "bars" && (
        <>
          <rect x="16" y="28" width="88" height="10" rx="5" fill="#fff" opacity=".45" />
          <rect x="16" y="52" width="60" height="10" rx="5" fill="#000" opacity=".2" />
          <rect x="16" y="76" width="76" height="10" rx="5" fill="#fff" opacity=".35" />
        </>
      )}
      {art.motif === "grid" && (
        <g fill="#fff" opacity=".3">
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={18 + c * 30} y={18 + r * 30} width="22" height="22" rx="4" />))}
        </g>
      )}
    </svg>
  );
}
