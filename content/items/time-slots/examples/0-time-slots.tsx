"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TimeSlots, buildSlots } from "@/components/ui/some-uiux/time-slots/time-slots";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Time Slots";
export const flush = true;

const HOST_ZONE = "Asia/Ho_Chi_Minh";
const ZONES = [
  { value: "Asia/Ho_Chi_Minh", label: "Ho Chi Minh" },
  { value: "Europe/London", label: "London" },
  { value: "America/New_York", label: "New York" },
];
/** The first bookable day: everything before it is in the past or fully booked. */
const FIRST_DAY = new Date(2026, 10, 30);

export default function TimeSlotsExample() {
  const [day, setDay] = useState<Date>(FIRST_DAY);
  const [viewer, setViewer] = useState(HOST_ZONE);

  const slots = useMemo(() => {
    const at = (h: number, m: number) => new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), h - 7, m));
    return buildSlots({ day, timeZone: HOST_ZONE, from: "09:00", to: "12:30", step: 30, busy: [{ start: at(10, 0), end: at(11, 0) }] });
  }, [day]);

  const heading = day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="flex flex-col items-center gap-6 px-4 py-8 sm:flex-row sm:items-start sm:justify-center">
      <Calendar
        mode="single"
        value={{ from: day, to: day }}
        onValueChange={(r) => r.from && setDay(r.from)}
        defaultMonth={FIRST_DAY}
        min={FIRST_DAY}
        locale="en-US"
      />
      <div className="flex w-full max-w-[236px] shrink-0 flex-col gap-2 sm:w-[236px] sm:pt-[35px]">
        <div className="text-[13.5px] font-medium">{heading}</div>
        <TimeSlots key={day.toDateString()} slots={slots} timeZone={viewer} locale="en-US" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Viewer is in">
            <SegmentedControl size="sm" aria-label="Viewer is in" value={viewer} onValueChange={setViewer} options={ZONES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
