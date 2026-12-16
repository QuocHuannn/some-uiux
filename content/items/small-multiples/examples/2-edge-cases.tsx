"use client";

import { useState } from "react";
import { SmallMultiples } from "@/components/ui/some-uiux/small-multiples/small-multiples";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const PERIODS = Array.from({ length: 8 }, (_, i) => ({ short: `Q${(i % 4) + 1} ${2025 + Math.floor(i / 4)}`, long: `Quarter ${(i % 4) + 1} of ${2025 + Math.floor(i / 4)}` }));
const ODD = [
  { id: "a", name: "A product line with a very long name that will not fit on one line", values: [12, 14, 13, 17, 19, 22, 21, 26] },
  { id: "b", name: "Constant", values: [40, 40, 40, 40, 40, 40, 40, 40] },
  { id: "c", name: "Down to zero", values: [30, 24, 18, 12, 8, 4, 1, 0] },
];

export default function SmallMultiplesEdgeCases() {
  const [data, setData] = useState("odd");
  return (
    <>
      <div className="mx-auto w-full max-w-[920px] p-4 sm:p-6">
        <SmallMultiples key={data} title="Quarterly units" series={data === "odd" ? ODD : []} periods={PERIODS} growthLag={4} />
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
                { value: "odd", label: "Three odd series" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
