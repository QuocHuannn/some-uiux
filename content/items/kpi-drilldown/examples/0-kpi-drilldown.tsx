"use client";

import { KpiDrilldown } from "@/components/ui/some-uiux/kpi-drilldown/kpi-drilldown";
import { END, SHOP_DIMENSIONS, SHOP_KPIS } from "./demo-data";

export const title = "KPI Drilldown";

export default function KpiDrilldownExample() {
  return (
    <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <KpiDrilldown kpis={SHOP_KPIS} dimensions={SHOP_DIMENSIONS} end={END} currency="£" title="Trading overview" />
    </div>
  );
}
