"use client";

import { useState } from "react";
import { AiWorkflow } from "@/components/ui/some-uiux/ai-workflow/ai-workflow";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Start from a trigger";
export const flush = true;

export default function StartFromATriggerExample() {
  const [loading, setLoading] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <AiWorkflow key={round} title="Morning stock check" description="A new workflow: pick a trigger, then add steps" loading={loading} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <Switch checked={loading} onCheckedChange={setLoading} label="Still loading" />
          </PanelRow>
          <PanelRow label="Steps">
            <Button variant="secondary" size="sm" onClick={() => setRound((n) => n + 1)}>
              Clear the workflow
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
