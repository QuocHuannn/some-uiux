"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SplitFlapText } from "@/components/ui/some-uiux/split-flap-text/split-flap-text";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Split-Flap Text";

const STATUS = ["On time", "Delayed", "Boarding", "Departed"];

export default function SplitFlapTextExample() {
  const [status, setStatus] = useState(STATUS[0]);

  return (
    <div className="flex flex-col items-center gap-8 py-10">
      <SplitFlapText words={["DEPLOYING", "BUILD 418", "ALL GREEN", "SHIPPED"]} className="text-[30px] sm:text-[44px]" />
      <div className="w-full max-w-[420px] rounded-[14px] border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[12.5px] text-muted-foreground">Release train</div>
            <div className="truncate text-[15px] font-medium">v2.8 · production</div>
          </div>
          <SplitFlapText text={status} length={8} className="text-[24px]" />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Status">
            <SegmentedControl aria-label="Status" size="sm" value={status} onValueChange={setStatus} options={STATUS.map((s) => ({ value: s, label: s }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
