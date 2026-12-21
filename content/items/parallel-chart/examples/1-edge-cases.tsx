"use client";

import { useState } from "react";
import { ParallelChart, type ParallelAxis, type ParallelItem } from "@/components/ui/some-uiux/parallel-chart/parallel-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const SOIL: ParallelAxis[] = [
  { key: "ph", label: "pH", min: 4, max: 9 },
  { key: "moisture", label: "Moisture", format: (v) => `${v}%` },
  { key: "temp", label: "Soil temp", format: (v) => `${v}°C` },
  { key: "n", label: "Nitrogen", format: (v) => `${v} ppm` },
];
const CASES: Record<string, { axes: ParallelAxis[]; data: ParallelItem[] }> = {
  gaps: {
    axes: SOIL,
    data: [
      { key: "a", label: "Bed A", values: { ph: 6.4, moisture: 31, temp: -2, n: 42 } },
      { key: "b", label: "Bed B", values: { ph: 7.1, moisture: null, temp: 3, n: 18 } },
      { key: "c", label: "Bed C", values: { ph: 5.2, moisture: 44, temp: 1 } },
      { key: "d", label: "Orchard", values: { ph: 6.8, moisture: 22, temp: -4, n: 30 } },
    ],
  },
  one: { axes: SOIL, data: [{ key: "a", label: "Bed A", values: { ph: 6.4, moisture: 31, temp: 2, n: 42 } }] },
  long: {
    axes: [
      { key: "a", label: "Average weekly volunteer hours" },
      { key: "b", label: "Share of returning visitors", format: (v) => `${v}%` },
      { key: "c", label: "Donations per thousand visitors" },
    ],
    data: [
      { key: "x", label: "North library", values: { a: 42, b: 61, c: 120 } },
      { key: "y", label: "Harbour hall", values: { a: 18, b: 74, c: 95 } },
    ],
  },
  empty: { axes: SOIL, data: [] },
};
const OPTIONS = [
  { value: "gaps", label: "Gaps and below zero" },
  { value: "one", label: "One item" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("gaps");
  const c = CASES[kind]!;
  return (
    <>
      <ParallelChart axes={c.axes} data={c.data} label="Readings by site" empty="No readings uploaded yet" />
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
