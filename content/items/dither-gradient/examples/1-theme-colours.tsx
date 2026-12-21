"use client";

import { DitherGradient } from "@/components/ui/some-uiux/blocks/backgrounds/dither-gradient";

export const title = "Theme colours";

/**
 * A ramp from the card colour to the primary colour, all from theme tokens: it is re-read when the theme
 * changes, so the band is dark ink on paper in light mode and light ink on night in dark mode.
 */
const RAMP = [
  "--card",
  "color-mix(in oklab, var(--primary) 18%, var(--card))",
  "color-mix(in oklab, var(--primary) 55%, var(--card))",
  "--primary",
];

export default function ThemeColoursExample() {
  return (
    <div className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-col gap-1.5 px-6 pt-6 pb-4">
        <p className="text-[12px] font-medium text-muted-foreground">Changelog · 4.2</p>
        <h3 className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">Offline drafts and a calmer inbox</h3>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">The band below is drawn from your theme&apos;s card and primary colours. Switch the theme to watch it follow.</p>
      </div>
      <DitherGradient colors={RAMP} pattern="halftone" pixelSize={4} angle={270} sweep={1.2} scale={0.8} className="h-36 w-full" />
    </div>
  );
}
