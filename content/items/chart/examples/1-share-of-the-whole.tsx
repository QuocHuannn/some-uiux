"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Share of the whole";

const PASSED = [83.5, 83.5, 83, 82, 82, 88, 86.5, 87.5, 85, 79, 83, 83.5, 84, 88.5];
const RETRIED = [12.5, 12.5, 12.5, 13.5, 13.5, 10, 11, 10.5, 11.5, 15, 13, 12.5, 12, 10];
const FAILED = [4, 4, 4.5, 4.5, 4.5, 2, 2.5, 2, 3.5, 6, 4, 4, 4, 1.5];
const data = PASSED.map((passed, i) => ({ day: `Nov ${i + 1}`, Passed: passed, Retried: RETRIED[i]!, Failed: FAILED[i]! }));
const series = [
  { key: "Passed", label: "Passed" },
  { key: "Retried", label: "Retried" },
  { key: "Failed", label: "Failed", color: "var(--chart-5)" },
];

export default function ShareOfTheWhole() {
  return (
    <div className="p-4">
      <Chart type="area" data={data} x="day" series={series} label="Share of runs by outcome" stacked="percent" smooth fadeArea format={(v) => `${Math.round(v)}%`} />
    </div>
  );
}
