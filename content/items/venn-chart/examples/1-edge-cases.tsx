"use client";

import { useState } from "react";
import { VennChart, type VennRegion, type VennSet } from "@/components/ui/some-uiux/venn-chart/venn-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const CASES: Record<string, { sets: VennSet[]; data: VennRegion[]; format?: (v: number) => string }> = {
  disjoint: {
    sets: [
      { key: "a", label: "Morning swim" },
      { key: "b", label: "Evening swim" },
    ],
    data: [
      { sets: ["a"], value: 64 },
      { sets: ["b"], value: 81 },
    ],
  },
  huge: {
    sets: [
      { key: "a", label: "App" },
      { key: "b", label: "Web" },
      { key: "c", label: "Kiosk" },
    ],
    data: [
      { sets: ["a"], value: 4_210_000 },
      { sets: ["b"], value: 2_870_000 },
      { sets: ["c"], value: 312_000 },
      { sets: ["a", "b"], value: 1_940_000 },
      { sets: ["a", "c"], value: 88_000 },
      { sets: ["b", "c"], value: 41_000 },
      { sets: ["a", "b", "c"], value: 17_500 },
    ],
    format: (v) => compact.format(v),
  },
  long: {
    sets: [
      { key: "a", label: "Signed up for the weekly vegetable box" },
      { key: "b", label: "Came to at least one harvest supper" },
      { key: "c", label: "Volunteered on a planting day" },
    ],
    data: [
      { sets: ["a"], value: 40 },
      { sets: ["b"], value: 22 },
      { sets: ["c"], value: 9 },
      { sets: ["a", "b"], value: 14 },
      { sets: ["a", "b", "c"], value: 3 },
    ],
  },
  four: {
    sets: [
      { key: "a", label: "A" },
      { key: "b", label: "B" },
      { key: "c", label: "C" },
      { key: "d", label: "D" },
    ],
    data: [{ sets: ["a"], value: 4 }],
  },
  empty: {
    sets: [
      { key: "a", label: "Morning swim" },
      { key: "b", label: "Evening swim" },
    ],
    data: [],
  },
};
const OPTIONS = [
  { value: "disjoint", label: "No overlap" },
  { value: "huge", label: "Huge counts" },
  { value: "long", label: "Long names" },
  { value: "four", label: "Four sets" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("disjoint");
  const c = CASES[kind]!;
  return (
    <>
      <VennChart sets={c.sets} data={c.data} format={c.format} label="Members by activity" empty="Nobody has signed up yet" />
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
