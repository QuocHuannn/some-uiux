"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherDonutChart } from "@/components/ui/some-uiux/dither-donut-chart/dither-donut-chart";

export const title = "Dither Donut Chart";

const COLORS = { planner: "oklch(0.74 0.13 186)", coder: "oklch(0.72 0.14 340)", reviewer: "oklch(0.72 0.14 100)", search: "oklch(0.72 0.15 280)" };
const DATA = {
  this: { planner: 4200, coder: 9100, reviewer: 3300, search: 1800 },
  last: { planner: 3600, coder: 7400, reviewer: 3900, search: 2600 },
};

export default function Example() {
  const [period, setPeriod] = useState<"this" | "last">("this");
  const d = DATA[period];
  const data = [
    { key: "planner", label: "Planner", value: d.planner, color: COLORS.planner },
    { key: "coder", label: "Coder", value: d.coder, color: COLORS.coder },
    { key: "reviewer", label: "Reviewer", value: d.reviewer, color: COLORS.reviewer },
    { key: "search", label: "Search", value: d.search, color: COLORS.search },
  ];
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        aria-label="Period"
        size="sm"
        className="self-start"
        value={period}
        onValueChange={(v) => setPeriod(v as "this" | "last")}
        options={[
          { value: "this", label: "This quarter" },
          { value: "last", label: "Last quarter" },
        ]}
      />
      <DitherDonutChart data={data} centerLabel="Tokens" label="Tokens by agent" />
    </div>
  );
}
