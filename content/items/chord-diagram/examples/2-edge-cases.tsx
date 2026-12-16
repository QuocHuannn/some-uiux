"use client";

import { useState } from "react";
import { ChordDiagram, type ChordGroup } from "@/components/ui/some-uiux/chord-diagram/chord-diagram";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const ODD: ChordGroup[] = [
  { id: "a", label: "A team with an unusually long name" },
  { id: "b", label: "Only sends" },
  { id: "c", label: "Only receives" },
  { id: "d", label: "Silent" },
];
const ODD_M = [
  [0, 0, 30, 0],
  [55, 0, 12, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const MANY: ChordGroup[] = Array.from({ length: 12 }, (_, i) => ({ id: `g${i}`, label: `Desk ${i + 1}` }));
const MANY_M = MANY.map((_, i) => MANY.map((__, j) => (i === j ? 0 : ((i * 7 + j * 11) % 13) * 3 + ((i + j) % 4 === 0 ? 20 : 0))));
const EMPTY_M = ODD.map(() => ODD.map(() => 0));

const SETS: Record<string, { groups: ChordGroup[]; matrix: number[][] }> = { odd: { groups: ODD, matrix: ODD_M }, many: { groups: MANY, matrix: MANY_M }, empty: { groups: ODD, matrix: EMPTY_M } };

export default function ChordEdgeCases() {
  const [data, setData] = useState("odd");
  const set = SETS[data]!;
  return (
    <>
      <div className="w-full max-w-[560px]">
        <Card>
          <CardContent className="pt-5">
            <ChordDiagram key={data} groups={set.groups} matrix={set.matrix} label="Edge case flows" empty="Nothing has moved between desks yet" />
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
                { value: "odd", label: "One-way and silent" },
                { value: "many", label: "12 groups" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
