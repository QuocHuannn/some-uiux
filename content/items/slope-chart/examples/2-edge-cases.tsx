"use client";

import { useState } from "react";
import { SlopeChart, type SlopeItem } from "@/components/ui/some-uiux/slope-chart/slope-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const CASES: Record<string, SlopeItem[]> = {
  typical: [
    { key: "a", label: "Search", start: 42, end: 51 },
    { key: "b", label: "Chat", start: 38, end: 33 },
    { key: "c", label: "Agents", start: 12, end: 29 },
    { key: "d", label: "Batch", start: 25, end: 24 },
  ],
  one: [{ key: "a", label: "Search", start: 42, end: 51 }],
  ties: [
    { key: "a", label: "Search", start: 30, end: 30 },
    { key: "b", label: "Chat", start: 30, end: 30 },
    { key: "c", label: "Agents", start: 30, end: 30 },
  ],
  huge: [
    { key: "a", label: "Search", start: 4.2e12, end: 8.9e12 },
    { key: "b", label: "Chat", start: 7.7e12, end: 6.1e12 },
    { key: "c", label: "Agents", start: 1.1e12, end: 5.4e12 },
  ],
  long: [
    { key: "a", label: "Search across every connected knowledge source", start: 42, end: 51 },
    { key: "b", label: "Chat in the shared team workspace", start: 38, end: 33 },
    { key: "c", label: "Background agents with approvals", start: 12, end: 29 },
  ],
  empty: [],
};
const OPTIONS = [
  { value: "typical", label: "Typical" },
  { value: "one", label: "One item" },
  { value: "ties", label: "All equal" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  return (
    <>
      <SlopeChart data={CASES[kind]!} label="Weekly active teams by product" startLabel="Last year" endLabel="This year" format={kind === "huge" ? (v) => compact.format(v) : undefined} highlightKey="c" />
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
