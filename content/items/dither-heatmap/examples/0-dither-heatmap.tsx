"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DitherHeatmap } from "@/components/ui/some-uiux/dither-heatmap/dither-heatmap";

export const title = "Dither Heatmap";

const ROWS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"];
const DATA = {
  this: [
    [17, 10, 17, 24, 38, 72, 93, 93, 72, 38, 24, 10],
    [17, 17, 24, 24, 38, 65, 93, 100, 65, 38, 24, 17],
    [10, 17, 17, 24, 38, 79, 93, 93, 72, 44, 31, 17],
    [17, 10, 17, 31, 38, 72, 100, 93, 79, 44, 31, 24],
    [10, 17, 10, 24, 44, 79, 86, 93, 72, 51, 24, 10],
    [17, 17, 10, 10, 24, 31, 38, 31, 38, 24, 10, 3],
    [null, null, null, 17, 17, 24, 31, 31, 31, 24, 17, 10],
  ],
  last: [
    [10, 3, 10, 17, 31, 58, 72, 72, 58, 31, 17, 3],
    [10, 10, 17, 17, 31, 51, 72, 79, 51, 31, 17, 10],
    [3, 10, 10, 17, 31, 65, 72, 72, 58, 38, 24, 10],
    [10, 3, 10, 24, 31, 58, 79, 72, 65, 38, 24, 17],
    [3, 10, 3, 17, 38, 65, 65, 72, 58, 38, 17, 3],
    [10, 10, 3, 3, 17, 24, 31, 24, 31, 17, 3, 3],
    [null, null, null, null, 10, 17, 24, 24, 24, 17, 10, 3],
  ],
};

export default function Example() {
  const [period, setPeriod] = useState<"this" | "last">("this");
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        aria-label="Period"
        size="sm"
        className="self-start"
        value={period}
        onValueChange={(v) => setPeriod(v as "this" | "last")}
        options={[
          { value: "this", label: "This quarter" },
          { value: "last", label: "Last quarter" },
        ]}
      />
      <DitherHeatmap rows={ROWS} columns={HOURS} values={DATA[period]} max={100} color="oklch(0.74 0.13 186)" pitch={3} label="Agent runs by weekday and hour" />
    </div>
  );
}
