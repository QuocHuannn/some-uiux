"use client";

import { useState } from "react";
import { AiSidePanel } from "@/components/ui/some-uiux/ai-side-panel/ai-side-panel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "AI Side Panel";

export default function AiSidePanelExample() {
  const [start, setStart] = useState("open");
  return (
    <>
      <AiSidePanel key={start} defaultOpen={start === "open"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Panel starts">
            <SegmentedControl
              aria-label="Panel starts"
              size="sm"
              value={start}
              onValueChange={setStart}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Closed" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
