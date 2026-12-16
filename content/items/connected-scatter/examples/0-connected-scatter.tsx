"use client";

import { useState } from "react";
import { ConnectedScatter } from "@/components/ui/some-uiux/connected-scatter/connected-scatter";
import { CHANNELS, X_AXIS, Y_AXIS, formatTick } from "./demo-data";

export const title = "Connected Scatter";

export default function ConnectedScatterExample() {
  const [month, setMonth] = useState<number | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-[880px] gap-3 p-4 sm:p-6">
      <ConnectedScatter title="Ad spend and return by store" description="What each store spent on ads every month and what those ads earned back. Invented figures." series={CHANNELS} xAxis={X_AXIS} yAxis={Y_AXIS} targetRatio={4} formatTick={formatTick} onMonthChange={setMonth} />
      <p className="text-[12.5px] text-muted-foreground" aria-hidden="true">
        onMonthChange: {month === null ? "not settled yet" : `${month} (${CHANNELS[0]!.points[month]?.label})`}
      </p>
    </div>
  );
}
