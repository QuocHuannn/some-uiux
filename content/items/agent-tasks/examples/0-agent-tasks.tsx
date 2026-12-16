"use client";

import { useState } from "react";
import { AgentTasks } from "@/components/ui/some-uiux/agent-tasks/agent-tasks";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Tasks";

export default function AgentTasksExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <AgentTasks key={run} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Reset the list
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
