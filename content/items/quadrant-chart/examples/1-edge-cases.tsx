"use client";

import { useState } from "react";
import { QuadrantChart, type QuadrantPoint } from "@/components/ui/some-uiux/quadrant-chart/quadrant-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const CASES: Record<string, QuadrantPoint[]> = {
  negative: [
    { key: "a", label: "Maple Rd", x: -12, y: 8 },
    { key: "b", label: "Dockside", x: 6, y: -4 },
    { key: "c", label: "Kingsway", x: 14, y: 11 },
    { key: "d", label: "Elm Park", x: -5, y: -9 },
    { key: "e", label: "The Arcade", x: 2, y: 3 },
    { key: "f", label: "Northgate", x: -8, y: -1 },
  ],
  crowd: Array.from({ length: 24 }, (_, i) => ({ key: `p${i}`, label: `Branch ${i + 1}`, x: 20 + ((i * 37) % 60), y: 30 + ((i * 53) % 50) })),
  one: [{ key: "a", label: "Only shop", x: 4, y: 7 }],
  long: [
    { key: "a", label: "Riverside community garden market", x: 3, y: 9 },
    { key: "b", label: "Old town weekend antiques fair", x: 8, y: 2 },
    { key: "c", label: "Harbour night food stalls", x: 1, y: 4 },
  ],
  empty: [],
};
const OPTIONS = [
  { value: "negative", label: "Below zero" },
  { value: "crowd", label: "Crowded" },
  { value: "one", label: "One point" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("negative");
  return (
    <>
      <QuadrantChart
        data={CASES[kind]!}
        label="Shops by footfall and sales change"
        xLabel="Footfall change"
        yLabel="Sales change"
        xSplit={kind === "negative" ? 0 : undefined}
        ySplit={kind === "negative" ? 0 : undefined}
        quadrants={["Selling more", "Growing", "Shrinking", "Busy, selling less"]}
        formatX={(v) => `${v > 0 ? "+" : v < 0 ? "\u2212" : ""}${Math.abs(v)}%`}
        formatY={(v) => `${v > 0 ? "+" : v < 0 ? "\u2212" : ""}${Math.abs(v)}%`}
        height={kind === "crowd" ? 360 : 280}
        empty="No shops reported this month"
      />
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
