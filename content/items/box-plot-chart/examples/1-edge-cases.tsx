"use client";

import { useState } from "react";
import { BoxPlotChart, type BoxGroup } from "@/components/ui/some-uiux/box-plot-chart/box-plot-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const CASES: Record<string, BoxGroup[]> = {
  summary: [
    { key: "a", label: "Spring", stats: { min: 4.1, q1: 6.8, median: 8.2, q3: 9.9, max: 12.4, outliers: [15.8], count: 212 } },
    { key: "b", label: "Summer", stats: { min: 7.5, q1: 10.2, median: 12.9, q3: 14.1, max: 17.3, count: 230 } },
    { key: "c", label: "Autumn", stats: { min: 3.2, q1: 5.9, median: 7.1, q3: 8.8, max: 11.0, outliers: [1.1, 14.6, 16.2], count: 198 } },
  ],
  negative: [
    { key: "a", label: "North shore", values: [-6, -4, -3, -3, -2, -1, 0, 1, 2, 3, 9] },
    { key: "b", label: "Valley", values: [-12, -9, -8, -7, -7, -5, -4, -2, -1] },
    { key: "c", label: "Coast", values: [-2, 0, 1, 1, 2, 3, 4, 4, 5, 6] },
  ],
  one: [{ key: "a", label: "Only sample", values: [42] }],
  long: [
    { key: "a", label: "Overnight freight through the northern distribution centre", values: [12, 14, 15, 15, 17, 18, 22, 31] },
    { key: "b", label: "Same-day courier inside the city ring", values: [3, 4, 4, 5, 5, 6, 7, 9] },
    { key: "c", label: "Click and collect at partner lockers", values: [6, 7, 8, 8, 9, 11, 12] },
  ],
  empty: [],
};
const OPTIONS = [
  { value: "summary", label: "Ready quartiles" },
  { value: "negative", label: "Below zero" },
  { value: "one", label: "One value" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];
const LABELS: Record<string, string> = {
  summary: "Rainfall per week, mm",
  negative: "Overnight low, °C",
  one: "Single reading",
  long: "Hours to delivery by service",
  empty: "No readings yet",
};

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("summary");
  return (
    <>
      <BoxPlotChart data={CASES[kind]!} label={LABELS[kind]!} orientation={kind === "long" ? "horizontal" : "vertical"} empty="No readings in this range yet" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={kind} onValueChange={setKind} options={OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
