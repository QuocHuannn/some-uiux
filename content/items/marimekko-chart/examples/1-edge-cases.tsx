"use client";

import { useState } from "react";
import { MarimekkoChart, type MarimekkoCategory, type MarimekkoColumn } from "@/components/ui/some-uiux/marimekko-chart/marimekko-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const MODES: MarimekkoCategory[] = [
  { key: "walk", label: "Walk" },
  { key: "bike", label: "Bike" },
  { key: "bus", label: "Bus" },
];
const CASES: Record<string, { categories: MarimekkoCategory[]; data: MarimekkoColumn[] }> = {
  narrow: {
    categories: MODES,
    data: [
      { key: "a", label: "Centre", values: [520, 310, 880] },
      { key: "b", label: "Docks", values: [40, 22, 31] },
      { key: "c", label: "Hill", values: [12, 3, 25] },
      { key: "d", label: "Suburbs", values: [140, 95, 610] },
      { key: "e", label: "Airport", values: [2, 0, 9] },
    ],
  },
  gaps: {
    categories: MODES,
    data: [
      { key: "a", label: "Centre", values: [520, null, 880] },
      { key: "b", label: "Suburbs", values: [0, 0, 610] },
      { key: "c", label: "Old town", values: [300, -40, 120] },
    ],
  },
  one: { categories: MODES, data: [{ key: "a", label: "Whole city", values: [1300, 640, 2100] }] },
  long: {
    categories: [
      { key: "walk", label: "Walking the whole way" },
      { key: "bike", label: "Own or shared bicycle" },
      { key: "bus", label: "Bus, tram or train" },
    ],
    data: [
      { key: "a", label: "Inner city neighbourhoods", values: [520, 310, 880] },
      { key: "b", label: "Outer ring and new estates", values: [140, 95, 610] },
    ],
  },
  empty: { categories: MODES, data: [] },
};
const OPTIONS = [
  { value: "narrow", label: "Narrow columns" },
  { value: "gaps", label: "Zeros and gaps" },
  { value: "one", label: "One column" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("narrow");
  const c = CASES[kind]!;
  return (
    <>
      <MarimekkoChart key={kind} categories={c.categories} data={c.data} label="Trips to school by area and mode" empty="No trips logged yet" />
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
