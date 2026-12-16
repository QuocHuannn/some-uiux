"use client";

import { useState } from "react";
import { ChoroplethExplorer } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-explorer";
import { US_STATES } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-us-states";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { METRICS, withValues } from "./demo-data";

export const title = "One area, controlled zoom";

const MAPS = [withValues(US_STATES, 2_400_000)];

export default function ChoroplethControlled() {
  const [region, setRegion] = useState<string | null>("ca");
  return (
    <>
      <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
        <ChoroplethExplorer title="Repeat buyers by state" maps={MAPS} metrics={METRICS} defaultMetric="penetration" region={region} onRegionChange={setRegion} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Zoom">
            <SegmentedControl
              aria-label="Zoom"
              size="sm"
              value={region ?? "all"}
              onValueChange={(v) => setRegion(v === "all" ? null : v)}
              options={[
                { value: "all", label: "All states" },
                { value: "ca", label: "California" },
                { value: "ny", label: "New York" },
                { value: "tx", label: "Texas" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
