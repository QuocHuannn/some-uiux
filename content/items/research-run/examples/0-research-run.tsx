"use client";

import { useState } from "react";
import { ResearchRun } from "@/components/ui/some-uiux/research-run/research-run";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Research Run";

export default function ResearchRunExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <ResearchRun key={run} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
