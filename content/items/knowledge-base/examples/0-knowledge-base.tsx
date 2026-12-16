"use client";

import { useState } from "react";
import { KnowledgeBase } from "@/components/ui/some-uiux/knowledge-base/knowledge-base";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Knowledge Base";

export default function KnowledgeBaseExample() {
  const [view, setView] = useState("sources");
  const [run, setRun] = useState(0);
  return (
    <>
      <KnowledgeBase key={`${view}-${run}`} className="mx-auto" defaultView={view as "sources" | "retrieval"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Opens on">
            <SegmentedControl
              aria-label="Opens on"
              size="sm"
              value={view}
              onValueChange={setView}
              options={[
                { value: "sources", label: "Sources" },
                { value: "retrieval", label: "Questions" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Reset the card
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
