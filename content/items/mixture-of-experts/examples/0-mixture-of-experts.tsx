"use client";

import { useState } from "react";
import { MixtureOfExperts } from "@/components/ui/some-uiux/mixture-of-experts/mixture-of-experts";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Mixture of Experts";

export default function MixtureOfExpertsExample() {
  const [capacity, setCapacity] = useState("1");
  const [speed, setSpeed] = useState("1");
  return (
    <>
      <MixtureOfExperts className="mx-auto" capacityFactor={capacity === "none" ? Infinity : Number(capacity)} speed={Number(speed)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Capacity">
            <SegmentedControl
              aria-label="Capacity"
              size="sm"
              value={capacity}
              onValueChange={setCapacity}
              options={[
                { value: "1", label: "Tight (1×)" },
                { value: "1.5", label: "Roomy (1.5×)" },
                { value: "none", label: "No limit" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "0.5", label: "0.5×" },
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
