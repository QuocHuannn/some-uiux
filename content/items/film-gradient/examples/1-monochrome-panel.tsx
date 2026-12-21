"use client";

import { FilmGradient } from "@/components/ui/some-uiux/blocks/backgrounds/film-gradient";

export const title = "Monochrome panel";

/**
 * The light mixed from the theme's muted text colour (a mid grey in both themes) on a dark ground, so it reads as black-and-white
 * stock whatever the theme's accent is. The grain is held still, like a print.
 */
export default function MonochromePanelExample() {
  return (
    <div className="mx-auto grid w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-[1fr_1.1fr]">
      <FilmGradient preset="veil" tone="dark" hues={["muted-foreground", "muted-foreground"]} staticGrain grain={0.5} speed={0.6} className="min-h-44 sm:min-h-72">
        <div className="flex h-full min-h-44 items-end p-5 sm:min-h-72">
          <p className="rounded-full bg-background/85 px-2.5 py-1 text-[12px] font-medium tracking-wide text-foreground uppercase backdrop-blur-sm">Archive · reel 07</p>
        </div>
      </FilmGradient>
      <div className="flex flex-col justify-center gap-2 p-6">
        <p className="text-[12px] font-medium text-muted-foreground">Restoration notes</p>
        <h3 className="text-balance text-[20px] leading-tight font-semibold tracking-[-0.02em]">Scanned frame by frame, dust left in</h3>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          The panel beside this text is drawn from your theme&apos;s muted text colour on its darkest surface. Switch the theme and it keeps the same night-time look.
        </p>
      </div>
    </div>
  );
}
