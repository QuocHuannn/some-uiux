"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { GooShare } from "@/components/ui/some-uiux/goo-share/goo-share";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Goo Share";

const HOURS = ["06:00", "12:00", "18:00", "00:00"];
const SOURCES = [
  { key: "sun", label: "Sun", color: "var(--chart-4)", mw: [14, 322, 61, 0] },
  { key: "wind", label: "Wind", color: "var(--chart-3)", mw: [188, 141, 176, 247] },
  { key: "water", label: "Water", color: "color-mix(in oklch, var(--chart-1), var(--chart-3))", mw: [92, 58, 104, 86] },
  { key: "cable", label: "Mainland cable", color: "var(--chart-1)", mw: [57, 0, 72, 31] },
  { key: "gas", label: "Gas", color: "var(--chart-5)", mw: [139, 23, 118, 44] },
];

/** An island's grid: through the day the same demand is met by other sources, and the mass runs from one to the next. */
export default function GooShareExample() {
  const [hour, setHour] = useState("12:00");
  const at = HOURS.indexOf(hour);
  const data = SOURCES.map(({ mw, ...s }) => ({ ...s, value: mw[at] ?? 0 }));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <section className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Where the island&rsquo;s power comes from</h3>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            <AnimatedNumber value={total} suffix=" MW" /> in use at {hour}
          </p>
        </div>
        <SegmentedControl aria-label="Time of day" size="sm" value={hour} onValueChange={(v) => setHour(v)} options={HOURS.map((h) => ({ value: h, label: h }))} />
      </div>
      <GooShare data={data} label="Electricity by source" unit="MW" className="mt-2" />
    </section>
  );
}
