"use client";

import { useState } from "react";
import { HorizonChart, type HorizonSeries } from "@/components/ui/some-uiux/horizon-chart/horizon-chart";

export const title = "Fixed extent, controlled day";

/** Two invented weeks of hourly p95 latency per service against its target, in percent; spikes past 40% stay in the top band. */
const HOURS = Array.from({ length: 14 * 24 }, (_, i) => {
  const d = Math.floor(i / 24) + 1;
  const h = i % 24;
  return { short: `Dec ${d} ${String(h).padStart(2, "0")}:00`, long: `December ${d}, ${String(h).padStart(2, "0")}:00` };
});
const svc = (id: string, name: string, base: number, spikeAt: number, spike: number): HorizonSeries => ({
  id,
  name,
  values: HOURS.map((_, i) => Math.round((base + 8 * Math.sin((i / 24) * Math.PI * 2 + base) + 3 * Math.sin(i * 0.23 + base) + spike * Math.exp(-(((i - spikeAt) / 5) ** 2))) * 10) / 10),
});
const SERVICES = [svc("auth", "auth", -6, 80, 70), svc("search", "search", 2, 200, 35), svc("checkout", "checkout", -12, 260, 48), svc("media", "media", 4, 30, -20), svc("notify", "notify", -2, 150, 22), svc("billing", "billing", -8, 300, 64)];
const TICKS = Array.from({ length: 7 }, (_, k) => ({ index: k * 48, label: `Dec ${k * 2 + 1}` }));

export default function HorizonFixedExtent() {
  const [day, setDay] = useState<number | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-3 p-4 sm:p-6">
      <HorizonChart title="API latency by service" description="Hourly p95 as the gap to each service's target, 1 to 14 December" series={SERVICES} days={HOURS} ticks={TICKS} baselineLabel="target" extent={40} defaultBands={4} defaultSort="name" onDayChange={setDay} />
      <p className="text-[12.5px] text-muted-foreground" aria-hidden="true">
        onDayChange: {day === null ? "null" : `${day} (${HOURS[day]?.long})`}
      </p>
    </div>
  );
}
