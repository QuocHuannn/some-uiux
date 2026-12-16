"use client";

import { useState } from "react";
import { HorizonChart } from "@/components/ui/some-uiux/horizon-chart/horizon-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const DAYS = Array.from({ length: 10 }, (_, i) => ({ short: `Day ${i + 1}`, long: `Day ${i + 1} of the trial` }));
const ROWS = [
  { id: "long", name: "A region with a very long name that has to truncate", values: [0, 4, 9, 14, 20, 26, 31, 36, 40, 44] },
  { id: "zero", name: "Exactly on baseline", values: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: "neg", name: "Falling", values: [-2, -6, -10, -15, -19, -24, -28, -33, -38, -44] },
];

export default function HorizonEdgeCases() {
  const [data, setData] = useState("few");
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
        <HorizonChart key={data} title="Trial conversion against plan" series={data === "few" ? ROWS : []} days={DAYS} baselineLabel="plan" defaultBands={2} />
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
                { value: "few", label: "Three rows" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
