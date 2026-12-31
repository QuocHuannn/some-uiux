"use client";

import { VeilReveal } from "@/components/ui/some-uiux/veil-reveal/veil-reveal";

export const title = "Veil Reveal";
export const flush = true;

export default function VeilRevealExample() {
  return (
    <div className="mx-auto w-full max-w-[440px] px-5 py-8 sm:py-10">
      <VeilReveal label="Ida's new picture" color="color-mix(in oklab, var(--chart-1) 72%, black)" openLabel="Unveil it" footer="On the kitchen wall until spring.">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/paintings/tree.webp" alt="Crayon drawing of an apple tree with a yellow bird in it" className="aspect-[4/3] w-full bg-muted object-cover" />
          <figcaption className="flex items-baseline justify-between gap-4 px-5 py-4">
            <span className="text-[16px] font-semibold tracking-[-0.01em]">The apple tree</span>
            <span className="text-[13px] text-muted-foreground">Ida, 6. Crayon on paper</span>
          </figcaption>
        </figure>
      </VeilReveal>
    </div>
  );
}
