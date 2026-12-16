"use client";

import { HorizonChart } from "@/components/ui/some-uiux/horizon-chart/horizon-chart";
import { CENTRES, DAYS, TICKS } from "./demo-data";

export const title = "Horizon Chart";

export default function HorizonChartExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
      <HorizonChart
        title="Orders against forecast"
        description="Daily orders at each fulfilment centre compared with its forecast, 1 August to 28 November 2026"
        series={CENTRES}
        days={DAYS}
        ticks={TICKS}
        baselineLabel="forecast"
      />
    </div>
  );
}
