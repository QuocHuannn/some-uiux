"use client";

import { useState } from "react";
import { VennChart, type VennRegion, type VennSet } from "@/components/ui/some-uiux/venn-chart/venn-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Venn Chart";

const SETS: VennSet[] = [
  { key: "swap", label: "Seed swap" },
  { key: "workshop", label: "Workshops" },
  { key: "plot", label: "Allotment plot" },
];
const SEASONS: Record<string, VennRegion[]> = {
  spring: [
    { sets: ["swap"], value: 214 },
    { sets: ["workshop"], value: 131 },
    { sets: ["plot"], value: 88 },
    { sets: ["swap", "workshop"], value: 76 },
    { sets: ["swap", "plot"], value: 49 },
    { sets: ["workshop", "plot"], value: 27 },
    { sets: ["swap", "workshop", "plot"], value: 19 },
  ],
  autumn: [
    { sets: ["swap"], value: 152 },
    { sets: ["workshop"], value: 167 },
    { sets: ["plot"], value: 95 },
    { sets: ["swap", "workshop"], value: 58 },
    { sets: ["swap", "plot"], value: 36 },
    { sets: ["workshop", "plot"], value: 41 },
    { sets: ["swap", "workshop", "plot"], value: 23 },
  ],
};

export default function VennChartExample() {
  const [season, setSeason] = useState("spring");
  const [count, setCount] = useState("3");
  return (
    <>
      <VennChart sets={count === "3" ? SETS : SETS.slice(0, 2)} data={SEASONS[season]!} label="Garden club members by activity" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Season">
            <SegmentedControl
              aria-label="Season"
              size="sm"
              value={season}
              onValueChange={setSeason}
              options={[
                { value: "spring", label: "Spring" },
                { value: "autumn", label: "Autumn" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Sets">
            <SegmentedControl
              aria-label="Sets"
              size="sm"
              value={count}
              onValueChange={setCount}
              options={[
                { value: "2", label: "Two" },
                { value: "3", label: "Three" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
