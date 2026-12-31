"use client";

import { useState } from "react";
import { FoggedPane } from "@/components/ui/some-uiux/fogged-pane/fogged-pane";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Settings";
export const flush = true;

const REFOG = { slow: 14, quick: 4, never: 0 } as const;

export default function DrawSomethingExample() {
  const [cleared, setCleared] = useState(false);
  const [refog, setRefog] = useState<keyof typeof REFOG>("never");
  const [brush, setBrush] = useState("12");
  return (
    <>
      <div className="mx-auto w-full max-w-[560px] px-5 py-8 sm:py-10">
        <FoggedPane label="Bridge at dusk" cleared={cleared} onClearedChange={setCleared} refog={REFOG[refog]} brush={Number(brush)} density={0.5} footer="Draw something">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/workspace/bridge-dusk.webp" alt="Stone bridge over a still river at dusk, its lamps lit" className="aspect-[2/1] w-full object-cover" />
        </FoggedPane>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mists over">
            <SegmentedControl aria-label="Mists over" value={refog} onValueChange={(v) => setRefog(v as keyof typeof REFOG)} options={[{ value: "quick", label: "Quickly" }, { value: "slow", label: "Slowly" }, { value: "never", label: "Not by itself" }]} />
          </PanelRow>
          <PanelRow label="Finger">
            <SegmentedControl aria-label="Finger" value={brush} onValueChange={setBrush} options={[{ value: "12", label: "Fine" }, { value: "22", label: "Wide" }, { value: "44", label: "Whole hand" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
