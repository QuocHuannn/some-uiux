"use client";

import { ChoroplethExplorer } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-explorer";
import { US_STATES } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-us-states";
import { AUSTRALIA, BRAZIL, FRANCE, GERMANY, UNITED_KINGDOM } from "./more-maps";
import { METRICS, withValues } from "./demo-data";

export const title = "Choropleth Explorer";

const MAPS = [
  withValues(UNITED_KINGDOM, 1_600_000, "£"),
  withValues(GERMANY, 1_700_000, "€"),
  withValues(FRANCE, 1_500_000, "€"),
  withValues(US_STATES, 2_400_000),
  withValues(AUSTRALIA, 1_300_000, "A$"),
  withValues(BRAZIL, 3_200_000, "R$"),
];

export default function ChoroplethExplorerExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6">
      <ChoroplethExplorer
        title="Coffee subscriptions by region"
        description="Invented figures for a roaster's subscription service over a rolling year. Pick a region to zoom in; eight US states have county detail."
        maps={MAPS}
        metrics={METRICS}
      />
    </div>
  );
}
