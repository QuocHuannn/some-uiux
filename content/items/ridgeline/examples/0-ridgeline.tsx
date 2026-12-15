"use client";

import { useState } from "react";
import { Ridgeline } from "@/components/ui/some-uiux/ridgeline/ridgeline";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { PERIODS } from "./data";

export const title = "Ridgeline";

const OPTIONS = [
  { value: "before", label: "Before the cache" },
  { value: "after", label: "After the cache" },
];

export default function RidgelineExample() {
  const [period, setPeriod] = useState("before");
  return (
    <>
      <Ridgeline series={PERIODS[period]!} label="Response time by region" unit="ms" domain={[0, 1000]} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Period">
            <SegmentedControl aria-label="Period" size="sm" value={period} onValueChange={setPeriod} options={OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
