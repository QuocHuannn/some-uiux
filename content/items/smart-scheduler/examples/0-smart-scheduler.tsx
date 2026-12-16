"use client";

import { useState } from "react";
import { SmartScheduler } from "@/components/ui/some-uiux/smart-scheduler/smart-scheduler";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Smart Scheduler";

export default function SmartSchedulerExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <SmartScheduler key={run} className="mx-auto" />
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
