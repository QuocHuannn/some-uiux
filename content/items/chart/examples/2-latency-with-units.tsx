"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Latency, with units";

const P50 = [433, 429, 447, 460, 398, 373, 398, 373, 410, 465, 447, 429, 429, 375];
const P95 = [1223, 1217, 1273, 1353, 1070, 941, 1033, 959, 1107, 1360, 1267, 1193, 1187, 915];
const data = P50.map((p50, i) => ({ day: `Nov ${i + 1}`, p50, p95: P95[i]! }));
const series = [
  { key: "p50", label: "p50" },
  { key: "p95", label: "p95" },
];

export default function LatencyWithUnits() {
  return (
    <div className="p-4">
      <Chart type="line" data={data} x="day" series={series} label="Latency percentiles" format={(v) => `${Math.round(v).toLocaleString("en-US")} ms`} />
    </div>
  );
}
