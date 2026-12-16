"use client";

import { useState } from "react";
import { PromptStudio } from "@/components/ui/some-uiux/prompt-studio/prompt-studio";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Prompt Studio";

export default function PromptStudioExample() {
  const [key, setKey] = useState(0);
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <PromptStudio key={key} className="mx-auto" productionId="v2" onPromote={(to, from) => setLog(`onPromote: ${to} (was ${from ?? "none"})`)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setKey((n) => n + 1)}>
              Reset the card
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
