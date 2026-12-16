"use client";

import { useState } from "react";
import { AgentLoop } from "@/components/ui/some-uiux/agent-loop/agent-loop";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Loop";

export default function AgentLoopExample() {
  const [model, setModel] = useState("named");
  const [loop, setLoop] = useState(false);
  return (
    <>
      <AgentLoop className="mx-auto" model={model === "named" ? { name: "Lumen 4 Pro" } : null} loop={loop} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Center">
            <SegmentedControl
              aria-label="Center"
              size="sm"
              value={model}
              onValueChange={setModel}
              options={[
                { value: "named", label: "Model name" },
                { value: "none", label: "Loop counter only" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Repeat">
            <Switch checked={loop} onCheckedChange={setLoop} label="Play again after the end" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
