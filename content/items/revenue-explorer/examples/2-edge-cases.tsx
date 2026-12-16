"use client";

import { useState } from "react";
import { RevenueExplorer, type RevenueMonth } from "@/components/ui/some-uiux/revenue-explorer/revenue-explorer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

// Four months of a young product (no earlier period to compare with), then a shrinking one where churn outruns growth.
const YOUNG: RevenueMonth[] = [
  { month: "2026-08", mrr: 1_900, new: 1_900, expansion: 0, churn: 0 },
  { month: "2026-09", mrr: 4_350, new: 2_600, expansion: 90, churn: 240 },
  { month: "2026-10", mrr: 6_980, new: 2_840, expansion: 210, churn: 420 },
  { month: "2026-11", mrr: 8_120, new: 1_720, expansion: 160, churn: 740 },
];
const SHRINKING: RevenueMonth[] = Array.from({ length: 14 }, (_, i) => {
  const mrr = Math.round(420_000 - i * 9_800);
  return { month: `${2025 + Math.floor((9 + i) / 12)}-${String(((9 + i) % 12) + 1).padStart(2, "0")}`, mrr, new: 6_200 - i * 120, expansion: 2_400, churn: 18_400 + i * 150 };
});

export default function RevenueExplorerEdgeCases() {
  const [data, setData] = useState("young");
  return (
    <>
      <div className="mx-auto w-full max-w-[820px] p-4 sm:p-6">
        <RevenueExplorer key={data} months={data === "young" ? YOUNG : data === "shrinking" ? SHRINKING : YOUNG.slice(0, 1)} defaultRange="all" currency={data === "shrinking" ? "£" : "$"} defaultSeries={data === "shrinking" ? ["churn"] : undefined} />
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
                { value: "young", label: "Four months" },
                { value: "shrinking", label: "Shrinking, churn only" },
                { value: "empty", label: "One month" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
