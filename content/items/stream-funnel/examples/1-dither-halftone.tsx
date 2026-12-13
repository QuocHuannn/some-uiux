"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StreamFunnel, type StreamFunnelPalette } from "@/components/ui/some-uiux/stream-funnel/stream-funnel";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Dither halftone conversion funnel";

const STAGES = [
  { key: "docs", label: "Viewed docs", count: 18600 },
  { key: "init", label: "Ran CLI init", count: 7440 },
  { key: "block", label: "Added a block", count: 3120 },
  { key: "prod", label: "Shipped to prod", count: 1490 },
];

export default function Example() {
  const [palette, setPalette] = useState<StreamFunnelPalette>("editorial");
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card px-5 py-7 shadow-xs sm:px-8 sm:pb-10">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b pb-5">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-foreground">Registry activation funnel</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Ordered Bayer 8x8 halftone cells with grid-snapped pixel sparks</p>
          </div>
          <p className="pt-0.5 text-[11.5px] font-medium tracking-[0.14em] text-muted-foreground uppercase">30-day cohort</p>
        </div>
        <StreamFunnel className="mt-6" stages={STAGES} surface="dither" palette={palette} label="Registry activation dither funnel" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Palette">
            <SegmentedControl
              aria-label="Palette"
              size="sm"
              value={palette}
              onValueChange={(v) => setPalette(v as StreamFunnelPalette)}
              options={[
                { value: "editorial", label: "Editorial" },
                { value: "cobalt", label: "Cobalt" },
                { value: "coral", label: "Coral" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
