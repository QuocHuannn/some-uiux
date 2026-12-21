"use client";

import { useState } from "react";
import { ParallelChart, type ParallelAxis, type ParallelItem } from "@/components/ui/some-uiux/parallel-chart/parallel-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Parallel Coordinates Chart";

const AXES: ParallelAxis[] = [
  { key: "range", label: "Range", format: (v) => `${v} km` },
  { key: "speed", label: "Top speed", format: (v) => `${v} km/h` },
  { key: "weight", label: "Weight", invert: true, format: (v) => `${v} kg` },
  { key: "charge", label: "Charge time", invert: true, format: (v) => `${v} h` },
  { key: "price", label: "Price", invert: true, format: (v) => `$${v.toLocaleString("en-US")}` },
];
const BIKES: ParallelItem[] = [
  { key: "commuter", label: "Commuter S", values: { range: 70, speed: 25, weight: 21, charge: 4.5, price: 1890 } },
  { key: "trail", label: "Trail 2", values: { range: 95, speed: 28, weight: 24, charge: 5.5, price: 3350 } },
  { key: "fold", label: "Fold Mini", values: { range: 45, speed: 25, weight: 15, charge: 3, price: 1450 } },
  { key: "cargo", label: "Cargo Long", values: { range: 110, speed: 25, weight: 34, charge: 6, price: 4100 } },
  { key: "city", label: "City Plus", values: { range: 80, speed: 32, weight: 22, charge: 4, price: 2600 } },
  { key: "tour", label: "Tour 9", values: { range: 140, speed: 28, weight: 27, charge: 7, price: 3900 } },
];

export default function ParallelChartExample() {
  const [focus, setFocus] = useState("fold");
  return (
    <>
      <ParallelChart axes={AXES} data={BIKES} label="Electric bikes on five measures" highlightKey={focus === "none" ? null : focus} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Highlight">
            <SegmentedControl
              aria-label="Highlight"
              size="sm"
              value={focus}
              onValueChange={setFocus}
              options={[
                { value: "none", label: "None" },
                { value: "fold", label: "Fold Mini" },
                { value: "tour", label: "Tour 9" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
