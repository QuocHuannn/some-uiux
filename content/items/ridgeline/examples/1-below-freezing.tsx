"use client";

import { useState } from "react";
import { Ridgeline, type RidgelineSeries } from "@/components/ui/some-uiux/ridgeline/ridgeline";
import { samples } from "./data";

export const title = "Below freezing";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Daily highs for a mountain town: a seasonal mean with a cold-snap tail in winter. */
const HIGHS: RidgelineSeries[] = MONTHS.map((m, k) => {
  const mean = 9 - 13 * Math.cos(((k + 0.4) / 12) * 2 * Math.PI);
  return { id: m.toLowerCase(), label: m, values: samples(k + 3, 31, [mean, 3.2], [mean - 8, 2.5], k < 2 || k > 10 ? 0.25 : 0.05).map((v) => v - 5) };
});

/** Negative values keep a true minus sign; the lifted ridge is controlled and named under the chart. */
export default function BelowFreezingExample() {
  const [lifted, setLifted] = useState<string | null>("jul");
  const month = HIGHS.find((s) => s.id === lifted);
  return (
    <div className="grid gap-3">
      <Ridgeline series={HIGHS} label="Daily highs by month" unit="°C" rowHeight={22} overlap={2.8} bandwidth={1.6} active={lifted} onActiveChange={(id) => id && setLifted(id)} />
      <p className="m-0 text-[12.5px] text-muted-foreground" aria-live="polite">
        {month ? `${month.label}: ${month.values.filter((v) => v < 0).length} of ${month.values.length} days stayed below freezing.` : ""}
      </p>
    </div>
  );
}
