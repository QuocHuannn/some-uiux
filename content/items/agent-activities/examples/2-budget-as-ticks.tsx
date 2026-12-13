"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { BudgetTicksActivity } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Budget as ticks";

const USED = ["20000", "62000", "90000", "118000", "130000"];

export default function BudgetTicksExample() {
  const [used, setUsed] = useState("62000");
  return (
    <>
      <div className="flex min-h-60 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          <BudgetTicksActivity agent="evals-nightly" icon={toolIcon("Forge")} used={Number(used)} budget={120000} softLimit={100000} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Used">
            <SegmentedControl aria-label="Used" size="sm" value={used} onValueChange={setUsed} options={USED.map((m) => ({ value: m, label: m }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
