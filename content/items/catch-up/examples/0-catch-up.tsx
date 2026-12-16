"use client";

import { useState } from "react";
import { CatchUp } from "@/components/ui/some-uiux/catch-up/catch-up";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Catch Up";

export default function CatchUpExample() {
  const [start, setStart] = useState("view");
  const [run, setRun] = useState(0);
  return (
    <>
      <CatchUp key={`${start}-${run}`} className="mx-auto" autoStart={start === "view"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Starts">
            <SegmentedControl
              aria-label="Starts"
              size="sm"
              value={start}
              onValueChange={setStart}
              options={[
                { value: "view", label: "When in view" },
                { value: "click", label: "On the button" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Reset the card
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
