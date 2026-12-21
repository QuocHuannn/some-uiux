"use client";

import { useState } from "react";
import { CandlestickChart, type Candle } from "@/components/ui/some-uiux/candlestick-chart/candlestick-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { walk } from "./data";

export const title = "Edge cases";

const CASES: Record<string, Candle[]> = {
  negative: walk(16, 4, 6, 9, -1.2, (i) => `${String(8 + i).padStart(2, "0")}:00`),
  many: walk(120, 5, 40, 3, 0.05, (i) => `Day ${i + 1}`, 900),
  flat: [
    { key: "a", label: "Mon", open: 50, high: 50, low: 50, close: 50 },
    { key: "b", label: "Tue", open: 50, high: 52, low: 49, close: 50 },
    { key: "c", label: "Wed", open: 50, high: 51, low: 48.5, close: 49 },
  ],
  one: [{ key: "a", label: "Today", open: 12.4, high: 13.9, low: 11.8, close: 13.1, volume: 420 }],
  empty: [],
};
const OPTIONS = [
  { value: "negative", label: "Below zero" },
  { value: "many", label: "120 periods" },
  { value: "flat", label: "No change" },
  { value: "one", label: "One period" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("negative");
  return (
    <>
      <CandlestickChart data={CASES[kind]!} label="Price per MWh" format={(v) => `${v < 0 ? "\u2212" : ""}$${Math.abs(v).toFixed(2)}`} average={kind === "many" ? 10 : 0} empty="Trading has not opened yet" />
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
