"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WeeklyHours, type WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Weekly Hours";
export const flush = true;

/** A neighbourhood noodle bar: a lunch and a dinner shift on weekdays, late nights on Friday and Saturday, closed Monday. */
const START: WeeklyHoursRange[] = [
  { day: "tue", start: "11:30", end: "14:30" },
  { day: "tue", start: "17:30", end: "22:00" },
  { day: "wed", start: "11:30", end: "14:30" },
  { day: "wed", start: "17:30", end: "22:00" },
  { day: "thu", start: "11:30", end: "14:30" },
  { day: "thu", start: "17:30", end: "22:00" },
  { day: "fri", start: "11:30", end: "14:30" },
  { day: "fri", start: "17:30", end: "01:00" },
  { day: "sat", start: "12:00", end: "01:00" },
  { day: "sun", start: "12:00", end: "20:00" },
];
const CLOCKS = [
  { value: "24", label: "24-hour" },
  { value: "12", label: "12-hour" },
];

export default function WeeklyHoursExample() {
  const [hours, setHours] = useState(START);
  const [clock, setClock] = useState("24");
  return (
    <div className="mx-auto grid w-full max-w-[680px] justify-items-center px-4 py-10">
      <WeeklyHours value={hours} onValueChange={setHours} hourCycle={clock === "12" ? 12 : 24} defaultRange={{ start: "11:30", end: "22:00" }} aria-label="Opening hours" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl aria-label="Clock" size="sm" options={CLOCKS} value={clock} onValueChange={setClock} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
