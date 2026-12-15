"use client";

import { useState } from "react";
import { WaffleChart, type WaffleCategory } from "@/components/ui/some-uiux/waffle-chart/waffle-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Waffle Chart";

const PERIODS: Record<string, WaffleCategory[]> = {
  week: [
    { key: "tools", label: "Tool calls", value: 412 },
    { key: "thinking", label: "Model thinking", value: 268 },
    { key: "approval", label: "Waiting on approval", value: 151 },
    { key: "retries", label: "Retries", value: 73 },
    { key: "idle", label: "Idle", value: 96 },
  ],
  month: [
    { key: "tools", label: "Tool calls", value: 1290 },
    { key: "thinking", label: "Model thinking", value: 1404 },
    { key: "approval", label: "Waiting on approval", value: 402 },
    { key: "retries", label: "Retries", value: 388 },
    { key: "idle", label: "Idle", value: 516 },
  ],
  quarter: [
    { key: "tools", label: "Tool calls", value: 2810 },
    { key: "thinking", label: "Model thinking", value: 5120 },
    { key: "approval", label: "Waiting on approval", value: 2400 },
    { key: "retries", label: "Retries", value: 1310 },
    { key: "idle", label: "Idle", value: 360 },
  ],
};
const OPTIONS = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];

export default function WaffleChartExample() {
  const [period, setPeriod] = useState("week");
  return (
    <>
      <div className="mx-auto w-full max-w-[640px]">
        <WaffleChart data={PERIODS[period]!} label="Where agent time goes" unit="min" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Period">
            <SegmentedControl aria-label="Period" size="sm" value={period} onValueChange={setPeriod} options={OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
