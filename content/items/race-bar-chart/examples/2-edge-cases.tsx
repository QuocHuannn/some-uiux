"use client";

import { useState } from "react";
import { RaceBarChart, type RaceFrame, type RaceItem } from "@/components/ui/some-uiux/race-bar-chart/race-bar-chart";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const ODD_ITEMS: RaceItem[] = [
  { id: "long", label: "A warehouse with a name far too long for the label column" },
  { id: "tie-a", label: "Tie A" },
  { id: "tie-b", label: "Tie B" },
  { id: "late", label: "Starts at zero" },
  { id: "gone", label: "Drops to zero" },
];
const ODD_FRAMES: RaceFrame[] = [
  { period: "Week 1", values: { long: 30, "tie-a": 20, "tie-b": 20, gone: 26 } },
  { period: "Week 2", values: { long: 34, "tie-a": 25, "tie-b": 25, late: 6, gone: 12 } },
  { period: "Week 3", values: { long: 36, "tie-a": 31, "tie-b": 31, late: 40, gone: 0 } },
];
const MANY_ITEMS: RaceItem[] = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, label: `Store ${String(i + 1).padStart(2, "0")}` }));
const MANY_FRAMES: RaceFrame[] = Array.from({ length: 8 }, (_, f) => ({
  period: `Day ${f + 1}`,
  values: Object.fromEntries(MANY_ITEMS.map((it, i) => [it.id, Math.round(900 + ((i * 37) % 29) * 30 + f * ((i * 11) % 7) * 45)])),
}));
const ONE_FRAME: RaceFrame[] = [{ period: "Only period", values: { long: 12, "tie-a": 9, "tie-b": 4 } }];

const SETS: Record<string, { items: RaceItem[]; frames: RaceFrame[] }> = {
  odd: { items: ODD_ITEMS, frames: ODD_FRAMES },
  many: { items: MANY_ITEMS, frames: MANY_FRAMES },
  one: { items: ODD_ITEMS, frames: ONE_FRAME },
  empty: { items: [], frames: [] },
};

export default function RaceBarChartEdgeCases() {
  const [data, setData] = useState("odd");
  const set = SETS[data]!;
  return (
    <>
      <div className="w-full max-w-[560px]">
        <Card>
          <CardContent className="pt-6">
            <RaceBarChart key={data} label="Edge case race" items={set.items} frames={set.frames} bars={data === "many" ? 10 : 8} autoPlay={false} frameDuration={900} empty="No periods recorded yet" />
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
                { value: "odd", label: "Ties, zeros, long name" },
                { value: "many", label: "30 items" },
                { value: "one", label: "One period" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
