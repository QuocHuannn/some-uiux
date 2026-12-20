"use client";

import { useState } from "react";
import { MultiRegionFailover } from "@/components/ui/some-uiux/multi-region-failover/multi-region-failover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Multi-Region Failover";

export default function MultiRegionFailoverExample() {
  const [speed, setSpeed] = useState("1");
  return (
    <>
      <MultiRegionFailover className="mx-auto" speed={Number(speed)} />
      <ExamplePanel>
        <PanelControls>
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
