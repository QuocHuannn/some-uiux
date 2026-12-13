"use client";

import { useState } from "react";
import { CompareSlider } from "@/components/ui/some-uiux/compare-slider/compare-slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Compare Slider";

const PHOTO = "/demo/workspace/harbour-morning.webp";

export default function CompareSliderExample() {
  const [interaction, setInteraction] = useState("drag");
  const [labels, setLabels] = useState("on");
  const [state, setState] = useState("enabled");

  return (
    <div className="mx-auto w-full max-w-[720px] py-2">
      <CompareSlider
        interaction={interaction as "drag" | "handle" | "hover"}
        disabled={state === "disabled"}
        beforeLabel={labels === "on" ? "Before" : undefined}
        afterLabel={labels === "on" ? "After" : undefined}
        aria-label="Edit comparison"
        before={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PHOTO} alt="Harbour at dawn, flat original" width={1200} height={800} className="size-full object-cover [filter:saturate(0.35)_contrast(0.82)_brightness(1.06)]" />
        }
        after={
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PHOTO} alt="Harbour at dawn, colour graded" width={1200} height={800} className="size-full object-cover [filter:saturate(1.12)_contrast(1.06)]" />
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Interaction">
            <SegmentedControl
              aria-label="Interaction"
              size="sm"
              value={interaction}
              onValueChange={setInteraction}
              options={[
                { value: "drag", label: "Drag anywhere" },
                { value: "handle", label: "Handle only" },
                { value: "hover", label: "Follow mouse" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Labels">
            <SegmentedControl aria-label="Labels" size="sm" value={labels} onValueChange={setLabels} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={[{ value: "enabled", label: "Enabled" }, { value: "disabled", label: "Disabled" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
