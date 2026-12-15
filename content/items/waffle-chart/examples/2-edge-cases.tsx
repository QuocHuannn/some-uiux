"use client";

import { useState } from "react";
import { WaffleChart, type WaffleCategory } from "@/components/ui/some-uiux/waffle-chart/waffle-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const CASES: Record<string, WaffleCategory[]> = {
  typical: [
    { key: "a", label: "Search", value: 52 },
    { key: "b", label: "Code edits", value: 31 },
    { key: "c", label: "Shell", value: 12 },
    { key: "d", label: "Other", value: 5 },
  ],
  one: [{ key: "a", label: "Search", value: 40 }],
  tiny: [
    { key: "a", label: "Search", value: 99_400 },
    { key: "b", label: "Code edits", value: 450 },
    { key: "c", label: "Shell", value: 120 },
    { key: "d", label: "Other", value: 30 },
  ],
  huge: [
    { key: "a", label: "Search", value: 8.2e12 },
    { key: "b", label: "Code edits", value: 3.1e12 },
    { key: "c", label: "Shell", value: 1.4e12 },
  ],
  long: [
    { key: "a", label: "Searching the internal knowledge base and every linked document", value: 46 },
    { key: "b", label: "Editing code across several repositories at once", value: 34 },
    { key: "c", label: "Running shell commands in the sandboxed workspace", value: 20 },
  ],
  empty: [],
};
const OPTIONS = [
  { value: "typical", label: "Typical" },
  { value: "one", label: "One category" },
  { value: "tiny", label: "Tiny shares" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  return (
    <>
      <div className="mx-auto w-full max-w-[640px]">
        <WaffleChart data={CASES[kind]!} label="Tool calls by kind" format={kind === "huge" ? (v) => compact.format(v) : undefined} />
      </div>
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
