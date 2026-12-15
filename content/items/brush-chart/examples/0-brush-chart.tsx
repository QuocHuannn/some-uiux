"use client";

import { useState } from "react";
import { BrushChart } from "@/components/ui/some-uiux/brush-chart/brush-chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DAY, END, RELEASE_NOTES, USERS } from "./data";

export const title = "Brush chart";

const PRESETS = [
  { value: "30", label: "30D" },
  { value: "90", label: "90D" },
  { value: "365", label: "1Y" },
  { value: "all", label: "All" },
];
const first = USERS[0]!.date as number;
const shortDate = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
const grouped = new Intl.NumberFormat("en-US");

/** The presets set `range` (the window glides there); dragging the strip reports back through onRangeChange and clears the preset. */
export default function BrushChartExample() {
  const [preset, setPreset] = useState<string>("90");
  const [range, setRange] = useState<[number, number]>([END - 89 * DAY, END]);
  const inView = USERS.filter((d) => (d.date as number) >= range[0] && (d.date as number) <= range[1]);
  const mean = inView.length ? Math.round(inView.reduce((s, d) => s + d.value, 0) / inView.length) : 0;
  const choose = (v: string) => {
    setPreset(v);
    setRange(v === "all" ? [first, END] : [END - (Number(v) - 1) * DAY, END]);
  };
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 text-[14px] font-medium">Daily active users</h3>
          <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
            {grouped.format(mean)} a day, {shortDate.format(range[0])} to {shortDate.format(range[1])}
          </p>
        </div>
        <SegmentedControl aria-label="Window" size="sm" value={preset} onValueChange={choose} options={PRESETS} />
      </div>
      <BrushChart
        data={USERS}
        label="Daily active users"
        unit="users"
        annotations={RELEASE_NOTES}
        range={range}
        onRangeChange={(r) => {
          setRange(r);
          setPreset("");
        }}
      />
    </div>
  );
}
