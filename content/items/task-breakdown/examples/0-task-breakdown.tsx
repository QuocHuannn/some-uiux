"use client";

import { useState } from "react";
import { TaskBreakdown } from "@/components/ui/some-uiux/task-breakdown/task-breakdown";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Task Breakdown";

export default function TaskBreakdownExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <TaskBreakdown key={run} className="mx-auto" />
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
