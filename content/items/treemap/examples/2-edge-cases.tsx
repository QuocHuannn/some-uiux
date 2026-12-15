"use client";

import { useState } from "react";
import { Treemap, type TreemapNode } from "@/components/ui/some-uiux/treemap/treemap";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const leaf = (id: string, label: string, value: number): TreemapNode => ({ id, label, value });
const CASES: Record<string, TreemapNode> = {
  typical: {
    id: "root",
    label: "Storage",
    children: [
      { id: "media", label: "Media", children: [leaf("video", "Video", 420), leaf("images", "Images", 180), leaf("audio", "Audio", 60)] },
      { id: "docs", label: "Documents", children: [leaf("pdf", "PDF", 140), leaf("sheets", "Sheets", 70)] },
      leaf("logs", "Logs", 90),
    ],
  },
  one: { id: "root", label: "Storage", children: [leaf("video", "Video", 420)] },
  tiny: {
    id: "root",
    label: "Storage",
    children: [leaf("video", "Video", 9800), ...Array.from({ length: 24 }, (_, i) => leaf(`small-${i}`, `Bucket ${i + 1}`, 4 + (i % 5)))],
  },
  huge: {
    id: "root",
    label: "Storage",
    children: [
      { id: "media", label: "Media", children: [leaf("video", "Video", 4.2e15), leaf("images", "Images", 1.8e15)] },
      leaf("logs", "Logs", 9e14),
    ],
  },
  long: {
    id: "root",
    label: "Storage across every workspace in the organisation",
    children: [
      { id: "media", label: "Media uploaded by the design and marketing teams", children: [leaf("video", "Recorded customer interviews and product demos", 420), leaf("images", "Screenshots attached to support conversations", 180)] },
      leaf("logs", "Application and audit logs kept for compliance", 90),
    ],
  },
  empty: { id: "root", label: "Storage", children: [] },
};
const OPTIONS = [
  { value: "typical", label: "Typical" },
  { value: "one", label: "One tile" },
  { value: "tiny", label: "Tiny tiles" },
  { value: "huge", label: "Huge values" },
  { value: "long", label: "Long names" },
  { value: "empty", label: "Empty" },
];

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("typical");
  return (
    <>
      <Treemap data={CASES[kind]!} label="Storage by kind" format={kind === "huge" ? (v) => `${compact.format(v)} B` : (v) => `${v} GB`} height={260} />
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
