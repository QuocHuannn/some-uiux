"use client";

import { useState } from "react";
import { BumpChart, type BumpSeries } from "@/components/ui/some-uiux/bump-chart/bump-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const CASES: Record<string, { periods: string[]; series: BumpSeries[] }> = {
  gaps: {
    periods: ["Jan", "Feb", "Mar", "Apr", "May"],
    series: [
      { key: "a", label: "Ridge trail", values: [80, 92, null, 101, 99] },
      { key: "b", label: "Lake loop", values: [95, 88, 90, 84, 97] },
      { key: "c", label: "Old rail path", values: [null, 70, 93, 96, 82] },
      { key: "d", label: "Summit", values: [60, null, null, 79, 104] },
    ],
  },
  one: {
    periods: ["Today"],
    series: [
      { key: "a", label: "Ridge trail", values: [80] },
      { key: "b", label: "Lake loop", values: [95] },
    ],
  },
  ties: {
    periods: ["Jan", "Feb", "Mar"],
    series: [
      { key: "a", label: "Ridge trail", values: [50, 50, 50] },
      { key: "b", label: "Lake loop", values: [50, 50, 50] },
      { key: "c", label: "Summit", values: [50, 60, 50] },
    ],
  },
  long: {
    periods: ["Spring", "Summer", "Autumn", "Winter"],
    series: [
      { key: "a", label: "Ridge trail through the eastern pine forest", values: [80, 92, 75, 60] },
      { key: "b", label: "Lake loop with the boardwalk extension", values: [95, 88, 90, 71] },
      { key: "c", label: "Old railway path to the harbour", values: [70, 74, 93, 88] },
    ],
  },
  empty: { periods: ["Jan", "Feb"], series: [] },
};
const OPTIONS = [
  { value: "gaps", label: "Gaps" },
  { value: "one", label: "One period" },
  { value: "ties", label: "Ties" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("gaps");
  const c = CASES[kind]!;
  return (
    <>
      <BumpChart periods={c.periods} series={c.series} label="Trail visits by month" empty="No trail counts yet" />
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
