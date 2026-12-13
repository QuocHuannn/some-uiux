"use client";

import { useState } from "react";
import { FloatingDock, type DockCorner } from "@/components/ui/some-uiux/floating-dock";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Corner";

const CORNERS: { value: DockCorner; label: string }[] = [
  { value: "top-left", label: "Top-left" },
  { value: "top-right", label: "Top-right" },
  { value: "bottom-left", label: "Bottom-left" },
  { value: "bottom-right", label: "Bottom-right" },
];

export default function CornerExample() {
  const [corner, setCorner] = useState<DockCorner>("bottom-right");
  return (
    <>
      <div className="relative h-80 w-full overflow-hidden rounded-xl border bg-muted/30 [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px]">
        <FloatingDock corner={corner} position="absolute" label="Floating panel">
          <div className="w-[254px] px-4 py-4">
            <p className="text-[13px] font-medium">Anything goes here</p>
            <p className="mt-1.5 text-[13px] leading-[19px] text-muted-foreground">A player, a call, a chat. Change the corner and it is there.</p>
          </div>
        </FloatingDock>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Corner">
            <SegmentedControl aria-label="Corner" size="sm" value={corner} onValueChange={(v) => setCorner(v as DockCorner)} options={CORNERS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
