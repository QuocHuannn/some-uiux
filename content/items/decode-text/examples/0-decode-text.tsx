"use client";

import { useState } from "react";
import { DecodeText } from "@/components/ui/some-uiux/text-animation/decode-text";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Decode Text";

const VALUES = ["sk-live-7f3a9c21", "Deploy approved", "agent-04 online"];

export default function DecodeTextExample() {
  const [value, setValue] = useState(VALUES[0]);
  return (
    <div className="grid gap-3 py-6">
      <DecodeText text={value} mono charset="hex" className="text-[18px]" />
      <DecodeText text="Show your agents at work" charset="alnum" className="text-[30px] font-semibold tracking-tight" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Value">
            <SegmentedControl aria-label="Value" size="sm" value={value} onValueChange={setValue} options={VALUES.map((v) => ({ value: v, label: v }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
