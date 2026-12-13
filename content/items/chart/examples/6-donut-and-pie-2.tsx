"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Donut and pie 2";

const data = [
  { model: "Atlas Max", runs: 4850 },
  { model: "Atlas", runs: 3070 },
  { model: "Atlas Mini", runs: 1740 },
  { model: "Other", runs: 530 },
];

export default function DonutAndPie2() {
  return (
    <div className="p-4">
      <Chart type="pie" data={data} x="model" series={[{ key: "runs", label: "Runs" }]} label="Runs by model" height={220} />
    </div>
  );
}
