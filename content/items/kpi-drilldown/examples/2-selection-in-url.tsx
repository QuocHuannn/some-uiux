"use client";

import { useState } from "react";
import { KpiDrilldown } from "@/components/ui/some-uiux/kpi-drilldown/kpi-drilldown";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { END, SHOP_DIMENSIONS, SHOP_KPIS } from "./demo-data";

export const title = "Selection kept in the URL";

// Built once: a new array on every render would replay the sparkline spring each time the page re-renders.
const URL_KPIS = SHOP_KPIS.filter((k) => k.id !== "repeat");

export default function KpiDrilldownSelectionInUrl() {
  // Stands in for a query parameter: a real page would read and write ?metric= with its router.
  const [metric, setMetric] = useState<string | null>("returns");
  const [range, setRange] = useState(90);
  return (
    <>
      <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <p className="mb-3 truncate rounded-lg bg-muted px-3 py-1.5 font-mono text-[12.5px] text-muted-foreground">
          /trading?range={range}
          {metric ? `&metric=${metric}` : ""}
        </p>
        <KpiDrilldown kpis={URL_KPIS} dimensions={SHOP_DIMENSIONS} end={END} currency="£" selected={metric} onSelectedChange={setMetric} range={range} onRangeChange={setRange} columns={2} title="Shared view" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Metric">
            <SegmentedControl
              aria-label="Metric from the URL"
              size="sm"
              value={metric ?? "none"}
              onValueChange={(v) => setMetric(v === "none" ? null : v)}
              options={[
                { value: "none", label: "None" },
                { value: "revenue", label: "Net sales" },
                { value: "returns", label: "Returns" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
