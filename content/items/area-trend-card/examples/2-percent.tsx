"use client";

import { useState } from "react";
import { AreaTrendCard } from "@/components/ui/some-uiux/blocks/analytics/area-trend-card";

import { DATA, PERIODS, SERIES } from "./data";

export const title = "Percent";

const Trend = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 11.5 6 8l2.5 2 5-5" />
  </svg>
);

export default function Example() {
  const [period, setPeriod] = useState("week");

  const { data, delta } = DATA[period];
  return (
    <>
      <div className="max-w-[640px] p-3 sm:p-4">
        <AreaTrendCard
          title="Agent runs"
          icon={<Trend />}
          data={data}
          x="day"
          series={SERIES}
          mode="percent"

          periods={PERIODS}
          period={period}
          onPeriodChange={setPeriod}
          delta={delta}
          unit="runs"
        />
      </div>

    </>
  );
}
