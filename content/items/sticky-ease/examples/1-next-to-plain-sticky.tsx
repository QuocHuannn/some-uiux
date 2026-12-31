"use client";

import { useState } from "react";
import { StickyEase } from "@/components/ui/some-uiux/sticky-ease/sticky-ease";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Next to plain sticky";
export const flush = true;

const card = "z-10 rounded-xl border border-border bg-card px-4 py-3 shadow-sm";

function Column({ eased, distance }: { eased: boolean; distance: number }) {
  return (
    <div className="flex flex-col items-stretch rounded-2xl bg-muted/60 px-3 pt-24 pb-3 sm:px-4 sm:pb-4">
      <StickyEase top={96} distance={distance} disabled={!eased} className={cn(card, "self-stretch")}>
        <p className="text-[14px] font-semibold">{eased ? "Eased" : "Plain sticky"}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{eased ? "Slows down, then leaves gently" : "Stops dead, leaves at once"}</p>
      </StickyEase>
      <div aria-hidden="true" className="mt-4 grid gap-2.5">
        {Array.from({ length: 13 }, (_, i) => (
          <div key={i} className="h-11 rounded-lg bg-foreground/[0.06]" />
        ))}
      </div>
    </div>
  );
}

export default function NextToPlainStickyExample() {
  const [distance, setDistance] = useState(40);
  return (
    <>
      <div role="region" aria-label="Two sticky cards side by side, scroll to compare" tabIndex={0} className="h-[560px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <div className="mx-auto max-w-2xl px-4 pt-14 pb-[560px]">
          <p className="text-[14px] text-muted-foreground">Both cards stop at the same line and let go at the same place. Scroll down and back.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5">
            <Column eased={false} distance={0} />
            <Column eased distance={distance / 100} />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Distance">
            <Slider aria-label="Distance" className="w-56" min={10} max={100} step={5} value={distance} onValueChange={setDistance} formatValue={(v) => `${v}% of the view`} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
