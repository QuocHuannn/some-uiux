"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpressiveSlider } from "@/components/ui/some-uiux/expressive-slider/expressive-slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Expressive Slider";

const percent = (v: number) => `${v}%`;
const minutes = (v: number) => `${v} min`;

export default function ExpressiveSliderExample() {
  const [length, setLength] = useState(25);
  const [state, setState] = useState("default");
  const disabled = state === "disabled";

  return (
    <>
      <div className="mx-auto grid w-full max-w-[420px] gap-9 px-5 py-10">
        <ExpressiveSlider variant="wave" label="Rain sound" defaultValue={35} formatValue={percent} disabled={disabled} />
        <div className="grid gap-1">
          <ExpressiveSlider variant="bubble" label="Focus block" value={length} onValueChange={setLength} min={5} max={90} step={5} formatValue={minutes} disabled={disabled} />
          <p dir="auto" className="text-[12.5px] text-muted-foreground">
            Three blocks with short breaks take <span className="font-medium text-foreground tabular-nums">{Math.round((length * 3 + 10) / 5) * 5} min</span>.
          </p>
        </div>
        <ExpressiveSlider variant="fluid" label="Screen warmth" defaultValue={60} formatValue={percent} disabled={disabled} />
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
