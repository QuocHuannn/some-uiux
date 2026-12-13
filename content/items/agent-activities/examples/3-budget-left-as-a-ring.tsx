"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BudgetRingActivity } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Budget left as a ring";

const LEFT = ["100000", "48000", "20000", "6000", "0"];

export default function BudgetRingExample() {
  const [left, setLeft] = useState("48000");
  return (
    <>
      <div className="flex min-h-44 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          <BudgetRingActivity agent="checker" left={Number(left)} total={100000} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Left">
            <SegmentedControl aria-label="Left" size="sm" value={left} onValueChange={setLeft} options={LEFT.map((m) => ({ value: m, label: m }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
