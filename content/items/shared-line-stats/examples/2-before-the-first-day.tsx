"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SharedLineStats } from "@/components/ui/some-uiux/shared-line-stats/shared-line-stats";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Before the first day";

const WEEKS = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7", "Week 8"];
const readers = [120, 180, 240, 260, 390, 470, 610, 820];
const opened = [0.61, 0.58, 0.6, 0.55, 0.57, 0.52, 0.54, 0.51];

export default function BeforeTheFirstDayExample() {
  const [weeks, setWeeks] = useState("8");
  const n = Number(weeks);
  return (
    <>
      <div className="mx-auto w-full max-w-sm">
        <SharedLineStats
          title="Letter"
          period={n ? `${n} ${n === 1 ? "week" : "weeks"}` : undefined}
          height={120}
          points={WEEKS.slice(0, n)}
          emptyText="The first letter goes out on Sunday."
          stats={[
            { id: "readers", label: "Readers", values: readers.slice(0, n) },
            { id: "opened", label: "Opened", values: opened.slice(0, n), format: { style: "percent" }, color: "var(--chart-3)" },
          ]}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sent so far">
            <SegmentedControl
              size="sm"
              aria-label="Sent so far"
              value={weeks}
              onValueChange={setWeeks}
              options={[
                { value: "0", label: "None" },
                { value: "1", label: "One" },
                { value: "4", label: "Four" },
                { value: "8", label: "Eight" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
