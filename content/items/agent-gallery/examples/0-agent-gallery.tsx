"use client";

import { useState } from "react";
import { AgentGallery } from "@/components/ui/some-uiux/agent-gallery/agent-gallery";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Gallery";

export default function AgentGalleryExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <AgentGallery key={run} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Reset installs
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
