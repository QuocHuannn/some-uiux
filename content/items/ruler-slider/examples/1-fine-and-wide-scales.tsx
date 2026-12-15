"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RulerSlider } from "@/components/ui/some-uiux/ruler-slider/ruler-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Fine and wide scales";

const compact = (v: number) => (v >= 1000 ? `${Number((v / 1000).toFixed(1))}k` : String(v));

export default function RulerSliderScales() {
  const [spacing, setSpacing] = useState("10");
  const [budget, setBudget] = useState(64000);
  const gap = Number(spacing);

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] gap-8 px-5 py-10">
        <RulerSlider label="Top p" defaultValue={0.92} min={0} max={1} step={0.01} spacing={gap} />
        <div className="grid gap-2">
          <RulerSlider
            label="Context budget"
            value={budget}
            onValueChange={setBudget}
            min={0}
            max={200000}
            step={500}
            majorEvery={20}
            spacing={gap}
            unit="tokens"
            formatTick={compact}
          />
          <div className="flex justify-center gap-2">
            {[8000, 64000, 200000].map((v) => (
              <Button key={v} variant="secondary" size="sm" onClick={() => setBudget(v)} aria-pressed={budget === v}>
                {compact(v)}
              </Button>
            ))}
          </div>
        </div>
        <RulerSlider label="Founded" defaultValue={1987} min={1900} max={2025} spacing={gap} formatValue={String} formatTick={String} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Spacing">
            <SegmentedControl
              aria-label="Spacing"
              size="sm"
              value={spacing}
              onValueChange={setSpacing}
              options={[
                { value: "6", label: "6px" },
                { value: "10", label: "10px" },
                { value: "16", label: "16px" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
