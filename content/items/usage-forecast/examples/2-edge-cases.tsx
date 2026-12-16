"use client";

import { useState } from "react";
import { UsageForecast, type UsageMetric } from "@/components/ui/some-uiux/usage-forecast/usage-forecast";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const cumulative = (daily: number[]) => daily.reduce<number[]>((out, v) => [...out, (out[out.length - 1] ?? 0) + v], []);

// Already over budget with ten days to go; a metric on its first day; a metric with no use at all.
const OVER: UsageMetric[] = [
  { id: "tokens", label: "Model tokens", unit: "tokens", readings: cumulative([4.1, 3.8, 5.2, 6.0, 4.4, 2.1, 2.3, 6.8, 7.4, 7.9, 8.6, 6.2, 3.0, 3.4, 9.1, 9.8, 10.4, 11.2, 9.9, 4.2].map((v) => v * 1e6)), budget: 100_000_000, price: { per: 1_000_000, rate: 2.5, unitLabel: "million tokens" } },
  { id: "first", label: "Day one", unit: "emails", readings: [1_840], budget: 50_000 },
  { id: "idle", label: "Unused add-on with a long name", unit: "minutes", readings: cumulative(Array.from({ length: 20 }, () => 0)), budget: 600, budgetStep: 10 },
];

export default function UsageForecastEdgeCases() {
  const [data, setData] = useState("over");
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
        <UsageForecast key={data} metrics={data === "over" ? OVER : data === "single" ? OVER.slice(0, 1) : []} period={{ start: "2026-11-01", days: 30 }} currency="€" description={data === "single" ? "One metric: no switch" : undefined} />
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
                { value: "over", label: "Over, day one, idle" },
                { value: "single", label: "One metric" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
