"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { RulerSlider } from "@/components/ui/some-uiux/ruler-slider/ruler-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Ruler Slider";

/** 172 cm reads 5 ft 8 in. */
function feet(cm: number) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
}

export default function RulerSliderExample() {
  const [height, setHeight] = useState(172);
  const [state, setState] = useState("default");
  const disabled = state === "disabled";

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] gap-8 px-5 py-10">
        <div className="grid gap-2">
          <RulerSlider label="Height" value={height} onValueChange={setHeight} min={100} max={220} unit="cm" disabled={disabled} />
          <p className="text-center text-[12.5px] text-muted-foreground">
            That is <span className="font-medium text-foreground tabular-nums">{feet(height)}</span>
          </p>
        </div>
        <RulerSlider label="Weight" defaultValue={68.5} min={30} max={150} step={0.5} majorEvery={10} unit="kg" disabled={disabled} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={setState}
              options={[
                { value: "default", label: "Default" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
