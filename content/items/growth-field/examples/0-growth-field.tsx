"use client";

import { GrowthField } from "@/components/ui/some-uiux/blocks/backgrounds/growth-field";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Growth Field";
export const flush = true;

export default function GrowthFieldExample() {
  return (
    <GrowthField className="w-full bg-background">
      <div className="flex min-h-[27rem] flex-col items-center justify-center gap-4 px-6 py-16 text-center sm:min-h-[32rem]">
        <h3 className="max-w-[15ch] text-balance text-[34px] leading-[1.04] font-semibold tracking-[-0.03em] sm:text-[52px]">Adopt a square metre of reef</h3>
        <p className="max-w-[42ch] text-pretty text-[15.5px] leading-relaxed text-muted-foreground">Divers plant your fragments in spring. You get their coordinates and a photo every season as they grow.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button>Adopt a square</Button>
          <Button variant="ghost">How it is planted</Button>
        </div>
      </div>
    </GrowthField>
  );
}
