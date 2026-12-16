"use client";

import { useState } from "react";
import { GoalTracker } from "@/components/ui/some-uiux/goal-tracker/goal-tracker";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Goal Tracker";

export default function GoalTrackerExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <GoalTracker key={run} className="mx-auto" />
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
