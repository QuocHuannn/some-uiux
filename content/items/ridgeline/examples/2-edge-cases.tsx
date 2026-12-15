"use client";

import { useState } from "react";
import { Ridgeline, type RidgelineSeries } from "@/components/ui/some-uiux/ridgeline/ridgeline";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { samples } from "./data";

export const title = "Edge cases";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const CASES: Record<string, RidgelineSeries[]> = {
  typical: [
    { id: "a", label: "Search", values: samples(1, 120, [220, 40], [480, 60], 0.15) },
    { id: "b", label: "Chat", values: samples(2, 120, [320, 50], [600, 70], 0.2) },
    { id: "c", label: "Agents", values: samples(3, 120, [640, 90], [1100, 120], 0.3) },
  ],
  one: [
    { id: "a", label: "Search", values: [240] },
    { id: "b", label: "Chat", values: [310, 312, 315] },
    { id: "c", label: "Agents", values: [] },
  ],
  huge: [
    { id: "a", label: "Search", values: samples(1, 120, [2.2e12, 4e11], [4.8e12, 6e11], 0.15) },
    { id: "b", label: "Chat", values: samples(2, 120, [3.2e12, 5e11], [6e12, 7e11], 0.2) },
  ],
  long: [
    { id: "a", label: "Search across every connected source", values: samples(1, 120, [220, 40], [480, 60], 0.15) },
    { id: "b", label: "Chat in the shared team workspace", values: samples(2, 120, [320, 50], [600, 70], 0.2) },
  ],
  empty: [],
};
const OPTIONS = [
  { value: "typical", label: "Typical" },
  { value: "one", label: "Few values" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  return (
    <>
      <Ridgeline series={CASES[kind]!} label="Latency by product" unit={kind === "huge" ? "" : "ms"} format={kind === "huge" ? (v) => compact.format(v) : undefined} />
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
