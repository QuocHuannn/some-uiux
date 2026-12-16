"use client";

import { useState } from "react";
import { Sunburst, type SunburstNode } from "@/components/ui/some-uiux/sunburst/sunburst";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const UNEVEN: SunburstNode = {
  id: "root",
  label: "Storage",
  children: [
    { id: "a", label: "A bucket with a remarkably long name for an arc", children: [{ id: "a1", label: "Logs", children: [{ id: "a1x", label: "2026", children: [{ id: "a1x1", label: "Q4", value: 410 }, { id: "a1x2", label: "Q3", value: 260 }] }] }] },
    { id: "b", label: "Flat leaf", value: 520 },
    { id: "c", label: "Zero branch", children: [{ id: "c1", label: "Nothing", value: 0 }] },
    { id: "d", label: "Single child", children: [{ id: "d1", label: "Only one", value: 180 }] },
    { id: "e", label: "Fifth branch", value: 90 },
    { id: "f", label: "Sixth branch", value: 60 },
  ],
};
const SLIVERS: SunburstNode = {
  id: "root",
  label: "Requests",
  children: Array.from({ length: 4 }, (_, b) => ({
    id: `r${b}`,
    label: `Region ${b + 1}`,
    children: Array.from({ length: 16 }, (_, i) => ({ id: `r${b}-${i}`, label: `Route ${i + 1}`, value: Math.round(1200 / (i + 1) + b * 40) })),
  })),
};
const EMPTY: SunburstNode = { id: "root", label: "Nothing yet", children: [{ id: "z", label: "Zero", value: 0 }] };
const SETS: Record<string, SunburstNode> = { uneven: UNEVEN, slivers: SLIVERS, empty: EMPTY };

export default function SunburstEdgeCases() {
  const [data, setData] = useState("uneven");
  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardContent className="pt-5">
            <Sunburst key={data} data={SETS[data]!} label="Edge case hierarchy" empty="Nothing has been measured yet" />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={setData}
              options={[
                { value: "uneven", label: "Uneven depth" },
                { value: "slivers", label: "64 leaves" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
