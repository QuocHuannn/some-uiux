"use client";

import { useState } from "react";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Donut and pie";

const WEEK = [
  { model: "Atlas Max", runs: 4850 },
  { model: "Atlas", runs: 3070 },
  { model: "Atlas Mini", runs: 1740 },
  { model: "Other", runs: 530 },
];
const MONTH = [
  { model: "Atlas Max", runs: 20400 },
  { model: "Atlas", runs: 13300 },
  { model: "Atlas Mini", runs: 7100 },
  { model: "Other", runs: 1900 },
];
const series = [{ key: "runs", label: "Runs" }];
const fmtK = (v: number) => (v >= 1000 ? `${+(v / 1000).toFixed(2)}k` : String(Math.round(v)));

export default function DonutAndPie() {
  const [period, setPeriod] = useState<"Week" | "Month">("Week");
  const rows = period === "Week" ? WEEK : MONTH;
  return (
    <div className="grid gap-3">
      <div className="p-4">
        <Chart type="donut" data={rows} x="model" series={series} label={`Runs by model, ${period.toLowerCase()}`} center="total" centerLabel="Runs" format={fmtK} height={220} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Period">
            <SegmentedControl aria-label="Period" size="sm" value={period} onValueChange={(v) => setPeriod(v as "Week" | "Month")} options={[{ value: "Week", label: "Week" }, { value: "Month", label: "Month" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
