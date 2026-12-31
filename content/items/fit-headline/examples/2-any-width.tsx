"use client";

import { useState } from "react";
import { FitHeadline } from "@/components/ui/some-uiux/fit-headline/fit-headline";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Any width";

export default function AnyWidthExample() {
  const [width, setWidth] = useState(62);
  return (
    <>
      <div className="flex min-h-[300px] items-center justify-center py-6">
        <article aria-label="Story" style={{ width: `${width}%` }} className="min-w-[180px] rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <p className="text-[12px] text-muted-foreground">Field notes</p>
          <FitHeadline as="h3" min={34} maxLines={5} className="mt-3">
            The bakery that only opens when it rains
          </FitHeadline>
          <p className="mt-4 text-[14px] leading-relaxed text-pretty text-muted-foreground">Nobody planned it. The first wet morning, forty people came in to get dry and stayed for the rye.</p>
        </article>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <Slider aria-label="Width" className="w-56" min={20} max={100} value={width} onValueChange={setWidth} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
