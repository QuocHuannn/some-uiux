"use client";

import { useState } from "react";
import { StackedSections } from "@/components/ui/some-uiux/stacked-sections/stacked-sections";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { PANES, TourPane } from "./panes";

export const title = "Stacked Sections";
export const flush = true;

export default function StackedSectionsExample() {
  const [scale, setScale] = useState(true);
  const [dim, setDim] = useState(true);

  return (
    <>
      <div
        role="region"
        aria-label="Product tour, scroll to stack the steps"
        tabIndex={0}
        className="h-[600px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="mx-auto max-w-[760px] px-4 pt-10 pb-24 sm:px-6">
          <h2 className="mb-6 text-[26px] leading-tight font-semibold tracking-tight">How a run stays safe</h2>
          <StackedSections offset={28} top={16} scaleStep={scale ? 0.04 : 0} dim={dim} paneClassName="rounded-2xl">
            {PANES.map((p) => (
              <TourPane key={p.id} {...p} />
            ))}
          </StackedSections>
          <p className="mt-10 text-center text-[13px] text-muted-foreground">That is the whole tour.</p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scale back">
            <Switch aria-label="Scale back" checked={scale} onCheckedChange={setScale} />
          </PanelRow>
          <PanelRow label="Dim">
            <Switch aria-label="Dim" checked={dim} onCheckedChange={setDim} />
          </PanelRow>
        </PanelControls>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
      </ExamplePanel>
    </>
  );
}
