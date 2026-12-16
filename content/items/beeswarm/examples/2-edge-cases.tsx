"use client";

import { useState } from "react";
import { Beeswarm, type BeeswarmDatum } from "@/components/ui/some-uiux/beeswarm/beeswarm";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const CATS = [
  { key: "a", label: "First" },
  { key: "b", label: "Second with a longer name" },
];
const METRIC = [{ key: "v", label: "Value" }];
const FEW: BeeswarmDatum[] = [
  { id: "f1", label: "Only a few", category: "a", values: { v: 12 } },
  { id: "f2", label: "Dots here", category: "b", values: { v: 40 } },
  { id: "f3", label: "A dot with a very long label that should truncate in the tooltip", category: "a", values: { v: 41 } },
  { id: "f4", label: "No value", category: "b", values: {} },
];
const TIES: BeeswarmDatum[] = Array.from({ length: 60 }, (_, i) => ({ id: `t${i}`, label: `Tie ${i + 1}`, category: i % 2 ? "a" : "b", values: { v: i < 50 ? 50 : 10 + i } }));
const DENSE: BeeswarmDatum[] = Array.from({ length: 1000 }, (_, i) => ({ id: `d${i}`, label: `Item ${i + 1}`, category: i % 3 ? "a" : "b", values: { v: Math.round(500 + 300 * Math.sin(i * 0.37) * Math.cos(i * 0.011)) } }));

const SETS: Record<string, { data: BeeswarmDatum[]; hidden?: string[] }> = { few: { data: FEW }, ties: { data: TIES }, dense: { data: DENSE }, hidden: { data: FEW, hidden: ["a", "b"] } };

export default function BeeswarmEdgeCases() {
  const [set, setSet] = useState("few");
  const s = SETS[set]!;
  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardContent className="pt-5">
            <Beeswarm key={set} data={s.data} metrics={METRIC} metric="v" categories={CATS} label="Edge case swarm" height={220} defaultHiddenCategories={s.hidden} empty="Every category is hidden. Turn one back on above." />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={set}
              onValueChange={setSet}
              options={[
                { value: "few", label: "Few, one missing" },
                { value: "ties", label: "50 ties" },
                { value: "dense", label: "1,000 dots" },
                { value: "hidden", label: "All hidden" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
