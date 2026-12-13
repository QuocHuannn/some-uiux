"use client";

import { useState } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Rings";

const TODAY = [
  { k: "Reviews", value: 420, goal: 600 },
  { k: "Evals", value: 45, goal: 30 },
  { k: "Deploys", value: 6, goal: 12 },
];
const YESTERDAY = [
  { k: "Reviews", value: 510, goal: 600 },
  { k: "Evals", value: 38, goal: 30 },
  { k: "Deploys", value: 9, goal: 12 },
];

export default function RingsExample() {
  const [day, setDay] = useState<"Today" | "Yesterday">("Today");
  return (
    <div className="grid gap-3">
      <div className="p-4">
        <Chart type="rings" data={day === "Today" ? TODAY : YESTERDAY} x="k" series={[{ key: "value", label: "Value" }]} goalKey="goal" label={`Progress, ${day.toLowerCase()}`} center="total" centerLabel="Overall" height={240} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Day">
            <SegmentedControl aria-label="Day" size="sm" value={day} onValueChange={(v) => setDay(v as "Today" | "Yesterday")} options={[{ value: "Today", label: "Today" }, { value: "Yesterday", label: "Yesterday" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
