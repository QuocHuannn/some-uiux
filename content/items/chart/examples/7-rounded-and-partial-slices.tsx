"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Rounded and partial slices";

const runs = [
  { model: "Atlas Max", runs: 4850 },
  { model: "Atlas", runs: 3070 },
  { model: "Atlas Mini", runs: 1740 },
  { model: "Other", runs: 530 },
];
// Each slice's arc follows its max; the value fills that share over a faint track.
const scores = [
  { k: "Accuracy", score: 49, max: 50 },
  { k: "Groundedness", score: 29, max: 30 },
  { k: "Latency", score: 14, max: 20 },
];

export default function RoundedAndPartial() {
  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:grid-cols-2">
      <Chart type="donut" data={runs} x="model" series={[{ key: "runs", label: "Runs" }]} label="Runs by model, rounded" rounded thickness={0.22} gap={6} height={220} />
      <Chart
        type="donut"
        data={scores}
        x="k"
        series={[{ key: "score", label: "Score" }]}
        maxKey="max"
        rounded
        thickness={0.22}
        gap={6}
        label="Scores out of their max"
        height={220}
        center={
          <div className="text-center">
            <div className="text-xl leading-none font-semibold tabular-nums">92</div>
            <div className="mt-1 text-xs text-muted-foreground">of 100</div>
          </div>
        }
      />
    </div>
  );
}
