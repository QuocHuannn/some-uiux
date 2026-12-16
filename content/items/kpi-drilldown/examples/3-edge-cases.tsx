"use client";

import { useState } from "react";
import { KpiDrilldown, type Kpi } from "@/components/ui/some-uiux/kpi-drilldown/kpi-drilldown";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const days = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

// Ten days of history (no earlier period for 7 or 30 days), a flat metric, a metric that goes negative, a long label,
// and a breakdown with a single row.
const ODD: Kpi[] = [
  { id: "young", label: "Signups since the soft launch of the referral programme in the Benelux pilot markets", unit: "count", aggregate: "sum", values: days(10, (i) => 40 + i * 6), breakdowns: { source: [{ id: "only", label: "Invite links shared by existing customers from inside the product", values: days(10, (i) => 40 + i * 6) }] } },
  { id: "flat", label: "Seats on contract", unit: "count", values: days(60, () => 1_200) },
  { id: "cash", label: "Net cash flow", unit: "currency", aggregate: "sum", values: days(60, (i) => Math.sin(i / 6) * 4_000 - 900) },
];

export default function KpiDrilldownEdgeCases() {
  const [data, setData] = useState("odd");
  return (
    <>
      <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <KpiDrilldown key={data} kpis={data === "odd" ? ODD : []} end="2026-12-14" ranges={[7, 30]} defaultRange={7} dimensions={[{ value: "source", label: "Source" }]} currency="€" defaultSelected={data === "odd" ? "young" : null} />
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
                { value: "odd", label: "Short, flat, negative" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
