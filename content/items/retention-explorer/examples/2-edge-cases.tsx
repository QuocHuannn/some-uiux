"use client";

import { useState } from "react";
import { RetentionExplorer, type RetentionSegment } from "@/components/ui/some-uiux/retention-explorer/retention-explorer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

// Three cohorts (too few for the newest-against-oldest change), one with nobody left, one of size zero, a gap in the
// middle of a row, and a long segment name.
const ODD: RetentionSegment[] = [
  { id: "a", label: "Customers who joined through the partner referral programme", cohorts: [
    { label: "Q1", size: 120, retained: [90, 61, 40, 33, 30, 28] },
    { label: "Q2", size: 85, retained: [41, null, 12, 0] },
    { label: "Q3", size: 0, retained: [0] },
  ] },
  { id: "b", label: "Direct", cohorts: [
    { label: "Q1", size: 410, retained: [380, 360, 351, 344, 340, 338] },
    { label: "Q2", size: 390, retained: [370, 352, 340, 333] },
    { label: "Q3", size: 450, retained: [430] },
  ] },
];

export default function RetentionExplorerEdgeCases() {
  const [data, setData] = useState("odd");
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
        <RetentionExplorer key={data} segments={data === "odd" ? ODD : []} periodLabel="Quarter" highlights={[1, 3]} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[
                { value: "odd", label: "Few and odd" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
