"use client";

import { useState } from "react";
import { AiInlineEdit } from "@/components/ui/some-uiux/ai-inline-edit/ai-inline-edit";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "AI Inline Edit";

export default function AiInlineEditExample() {
  const [key, setKey] = useState(0);
  return (
    <>
      <AiInlineEdit key={key} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setKey((n) => n + 1)}>
              Restore the sample text
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
