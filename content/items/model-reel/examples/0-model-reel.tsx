"use client";

import { useState } from "react";
import { ModelReel } from "@/components/ui/some-uiux/illustrations/model-reel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Model Reel";
export const flush = true;

export default function ModelReelExample() {
  const [rows, setRows] = useState<1 | 2>(2);
  return (
    <>
      <div className="flex min-h-[148px] items-center px-4 py-8">
        <ModelReel rows={rows} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rows">
            <SegmentedControl
              aria-label="Rows"
              size="sm"
              value={String(rows)}
              onValueChange={(v) => setRows(v === "1" ? 1 : 2)}
              options={[
                { value: "1", label: "1" },
                { value: "2", label: "2" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
