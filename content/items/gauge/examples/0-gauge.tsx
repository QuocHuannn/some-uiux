"use client";

import { useState } from "react";
import { Gauge, type GaugeVariant } from "@/components/ui/some-uiux/gauge/gauge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Gauge";

export default function GaugeExample() {
  const [value, setValue] = useState(64);
  const [variant, setVariant] = useState<string>("arc");
  const [size, setSize] = useState<string>("lg");

  return (
    <div className="flex min-h-[240px] w-full items-center justify-center py-6">
      <Gauge value={value} variant={variant as GaugeVariant} size={size as "sm" | "md" | "lg"} label="Context window used" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Value">
            <Slider aria-label="Value" value={value} onValueChange={setValue} size="sm" className="w-48" />
          </PanelRow>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={variant}
              onValueChange={setVariant}
              options={[
                { value: "circle", label: "Circle" },
                { value: "arc", label: "Arc" },
                { value: "semicircle", label: "Semicircle" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={setSize}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
