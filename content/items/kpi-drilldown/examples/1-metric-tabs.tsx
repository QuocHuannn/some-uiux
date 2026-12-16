"use client";

import { KpiDrilldown } from "@/components/ui/some-uiux/kpi-drilldown/kpi-drilldown";
import { API_KPIS, END } from "./demo-data";

export const title = "Compact cards with metric tabs";

export default function KpiDrilldownMetricTabs() {
  return (
    <div className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <KpiDrilldown kpis={API_KPIS} end={END} tabs card="compact" columns={4} defaultCompare ranges={[30, 90]} title="Platform health" meta="Refreshed Dec 14 at 09:00 UTC" />
    </div>
  );
}
