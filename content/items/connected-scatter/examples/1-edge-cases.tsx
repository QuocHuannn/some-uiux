"use client";

import { useState } from "react";
import { ConnectedScatter, type ScatterSeries } from "@/components/ui/some-uiux/connected-scatter/connected-scatter";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

/** Price against weekly volume: one series (no switch), a path that doubles back on itself, and points at the plot's edges. */
const ONE: ScatterSeries[] = [
  {
    id: "plan",
    name: "Pro plan",
    points: [
      { label: "Week 1", x: 10, y: 120 },
      { label: "Week 2", x: 12, y: 180 },
      { label: "Week 3", x: 14, y: 150 },
      { label: "Week 4", x: 12, y: 210 },
      { label: "Week 5", x: 18, y: 300 },
      { label: "Week 6", x: 20, y: 280 },
    ],
  },
];

export default function ConnectedScatterEdgeCases() {
  const [data, setData] = useState("one");
  return (
    <>
      <div className="mx-auto w-full max-w-[880px] p-4 sm:p-6">
        <ConnectedScatter
          key={data}
          title="Price and weekly volume"
          series={data === "one" ? ONE : []}
          xAxis={{ name: "Price", title: "Monthly price", min: 10, max: 20, step: 2 }}
          yAxis={{ name: "Volume", title: "New subscriptions", min: 100, max: 300, step: 50 }}
          targetRatio={15}
          periodLabel="Week"
          formatValue={(v) => (v < 50 ? `$${Math.round(v)}` : Math.round(v).toLocaleString("en-US"))}
        />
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
                { value: "one", label: "One series" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
