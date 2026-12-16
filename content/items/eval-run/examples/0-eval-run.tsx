"use client";

import { useState } from "react";
import { EvalRun } from "@/components/ui/some-uiux/eval-run/eval-run";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Eval Run";

export default function EvalRunExample() {
  const [filter, setFilter] = useState("broke");
  const [run, setRun] = useState(0);
  return (
    <>
      <EvalRun key={`${filter}-${run}`} className="mx-auto" defaultFilter={filter as "broke" | "all"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="List opens on">
            <SegmentedControl
              aria-label="List opens on"
              size="sm"
              value={filter}
              onValueChange={setFilter}
              options={[
                { value: "broke", label: "Newly failing" },
                { value: "all", label: "All" },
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
