"use client";

import { useState } from "react";
import { ReleaseReadiness } from "@/components/ui/some-uiux/release-readiness/release-readiness";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Release Readiness";

export default function ReleaseReadinessExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <ReleaseReadiness key={run} className="mx-auto" />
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
