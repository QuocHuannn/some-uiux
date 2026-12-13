"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { EasingCompare } from "@/components/ui/some-uiux/easing-curves/easing-curves";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "The kit's easings side by side";

export default function KitEasingsExample() {
  const [duration, setDuration] = useState("800");

  return (
    <>
      <div className="mx-auto w-full max-w-[640px] py-2">
        <EasingCompare duration={Number(duration)} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Duration">
            <SegmentedControl
              aria-label="Duration"
              size="sm"
              value={duration}
              onValueChange={setDuration}
              options={[
                { value: "280", label: "280 ms" },
                { value: "800", label: "800 ms" },
                { value: "1600", label: "1.6 s" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
