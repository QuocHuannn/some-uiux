"use client";

import { Chart } from "@/components/ui/some-uiux/chart/chart";

export const title = "Empty state";

export default function EmptyState() {
  return (
    <div className="p-4">
      <Chart type="line" data={[]} x="t" series={[{ key: "runs", label: "Runs" }]} label="Runs" height={180} empty="No runs in this range" />
    </div>
  );
}
