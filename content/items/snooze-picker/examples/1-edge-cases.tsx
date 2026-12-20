"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SnoozePicker, type SnoozeTimes } from "@/components/ui/some-uiux/snooze-picker/snooze-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Pinned clock, night and limits";
export const flush = true;

interface Scenario {
  value: string;
  label: string;
  /** The pinned "now", as a UTC instant. */
  now: number;
  timeZone: string;
  times?: SnoozeTimes;
  max?: Date;
  note: string;
}

/** A field technician's job list, seen at awkward moments. Clocks are pinned so every reader sees the same presets. */
const SCENARIOS: Scenario[] = [
  {
    value: "night",
    label: "01:30",
    now: Date.UTC(2026, 11, 21, 18, 30), // Tue 22 Dec, 01:30 in Ho Chi Minh City
    timeZone: "Asia/Ho_Chi_Minh",
    note: "Tuesday 01:30 in Ho Chi Minh City: Tomorrow becomes This morning, and Later today is not offered.",
  },
  {
    value: "dst",
    label: "Clocks change",
    now: Date.UTC(2027, 2, 14, 4, 0), // Sat 13 Mar, 22:00 in Chicago; clocks go forward at 02:00
    timeZone: "America/Chicago",
    times: { morning: "02:30" },
    note: "Saturday 22:00 in Chicago, early shift at 02:30: that time does not happen on Sunday, so it moves to 03:30.",
  },
  {
    value: "limit",
    label: "Deadline",
    now: Date.UTC(2026, 11, 23, 7, 45), // Wed 23 Dec, 14:45 in Ho Chi Minh City
    timeZone: "Asia/Ho_Chi_Minh",
    max: new Date(Date.UTC(2026, 11, 26, 5, 0)), // Sat 26 Dec, 12:00
    note: "The job must be done by Saturday 12:00: Next week is shown but cannot be picked.",
  },
];

export default function EdgeCasesExample() {
  const [pick, setPick] = useState("night");
  const [until, setUntil] = useState<Date | null>(null);
  const s = SCENARIOS.find((x) => x.value === pick) ?? SCENARIOS[0]!;
  return (
    <div className="mx-auto grid w-full max-w-[560px] justify-items-center gap-3 px-4 py-10">
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-card px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
          <span className="truncate text-[13.5px] font-medium">Pump room, block C</span>
          <span className="text-[12.5px] text-muted-foreground">Pressure gauge reads high after the filter swap.</span>
        </div>
        <SnoozePicker key={pick} value={until} onValueChange={setUntil} now={s.now} timeZone={s.timeZone} times={s.times} max={s.max} aria-label="Snooze the pump room job" />
      </div>
      <p className="w-full text-[12.5px] text-muted-foreground">{s.note}</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Moment">
            <SegmentedControl
              aria-label="Moment"
              size="sm"
              options={SCENARIOS.map(({ value, label }) => ({ value, label }))}
              value={pick}
              onValueChange={(v) => {
                setPick(v);
                setUntil(null);
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
