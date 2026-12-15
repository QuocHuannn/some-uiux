"use client";

import { useMemo, useState } from "react";
import { Treemap } from "@/components/ui/some-uiux/treemap/treemap";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { treeOf } from "./data";

export const title = "Treemap";

const MEASURES = [
  { value: "revenue", label: "Revenue" },
  { value: "customers", label: "Customers" },
];
const money = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}M` : `$${Math.round(v)}k`);
const count = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

export default function TreemapExample() {
  const [measure, setMeasure] = useState<"revenue" | "customers">("revenue");
  const data = useMemo(() => treeOf(measure), [measure]);
  return (
    <>
      <Treemap data={data} label={measure === "revenue" ? "Annual revenue" : "Customers"} format={measure === "revenue" ? money : count} colorLabel="Growth" formatColor={(v) => `${Math.round(v)}%`} height={380} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Measure">
            <SegmentedControl aria-label="Measure" size="sm" value={measure} onValueChange={(v) => setMeasure(v as "revenue" | "customers")} options={MEASURES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
