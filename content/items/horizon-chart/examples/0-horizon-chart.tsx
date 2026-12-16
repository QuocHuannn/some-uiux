"use client";

import { HorizonChart } from "@/components/ui/some-uiux/horizon-chart/horizon-chart";
import { CENTRES, DAYS, TICKS } from "./demo-data";

export const title = "Horizon Chart";

export default function HorizonChartExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
      <HorizonChart
        title="Order volume by fulfilment centre"
        description="Each centre's daily orders as the gap to its own forecast. 1 August to 28 November 2026."
        series={CENTRES}
        days={DAYS}
        ticks={TICKS}
        baselineLabel="forecast"
      />
    </div>
  );
}
