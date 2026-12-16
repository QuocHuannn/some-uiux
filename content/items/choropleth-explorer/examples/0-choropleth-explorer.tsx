"use client";

import { ChoroplethExplorer } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-explorer";
import { US_STATES } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-us-states";
import { AUSTRALIA, BRAZIL, CANADA, FRANCE, GERMANY, ITALY, UNITED_KINGDOM } from "./more-maps";
import { METRICS, withValues } from "./demo-data";

export const title = "Choropleth Explorer";

const MAPS = [
  withValues(US_STATES, 2_400_000),
  withValues(CANADA, 1_100_000, "CA$"),
  withValues(BRAZIL, 3_200_000, "R$"),
  withValues(UNITED_KINGDOM, 1_600_000, "£"),
  withValues(FRANCE, 1_500_000, "€"),
  withValues(GERMANY, 1_700_000, "€"),
  withValues(ITALY, 900_000, "€"),
  withValues(AUSTRALIA, 1_300_000, "A$"),
];

export default function ChoroplethExplorerExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
      <ChoroplethExplorer
        title="Revenue by region"
        description="Invented figures for the last twelve months. Pick a region to zoom in; eight US states have county detail."
        maps={MAPS}
        metrics={METRICS}
      />
    </div>
  );
}
