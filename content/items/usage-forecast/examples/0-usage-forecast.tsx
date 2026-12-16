"use client";

import { UsageForecast } from "@/components/ui/some-uiux/usage-forecast/usage-forecast";
import { METRICS, PERIOD } from "./demo-data";

export const title = "Usage Forecast";

export default function UsageForecastExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
      <UsageForecast metrics={METRICS} period={PERIOD} description="Lumenpath workspace, Growth plan" />
    </div>
  );
}
