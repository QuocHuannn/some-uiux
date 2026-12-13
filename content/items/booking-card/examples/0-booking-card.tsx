"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { buildSlots } from "@/components/ui/some-uiux/time-slots/slots";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { BookingCard } from "@/components/ui/some-uiux/blocks/schedule/booking-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Booking Card";

type HourCycle = "12" | "24";

const TZ = "Asia/Ho_Chi_Minh";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Two busy blocks a day on the host's clock: 9:45 to 10:30 and 1:45 to 2:30.
const getSlots = (day: Date, duration: number) => {
  const at = (h: number, m: number) => zonedInstant(TZ, day.getFullYear(), day.getMonth() + 1, day.getDate(), h, m);
  return buildSlots({
    day,
    timeZone: TZ,
    from: "09:00",
    to: "16:00",
    step: 30,
    duration,
    busy: [
      { start: at(9, 45), end: at(10, 30) },
      { start: at(13, 45), end: at(14, 30) },
    ],
  });
};

export default function BookingCardExample() {
  const [hourCycle, setHourCycle] = useState<HourCycle>("12");
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[680px]">
        <BookingCard
          key={run}
          getSlots={getSlots}
          description="Product review with Lena Ortiz, Inkbook"
          timeZone={TZ}
          defaultDay={new Date(2026, 11, 3)}
          defaultTime={zonedInstant(TZ, 2026, 12, 3, 10, 30)}
          defaultDuration={45}
          defaultRecurrence="biweekly"
          min={new Date(2026, 11, 1)}
          isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
          host={{ name: "Lena Ortiz", timeZone: "Australia/Sydney" }}
          where={{ label: "Video call", detail: "The link is in the invite" }}
          onChangeTimeZone={() => {}}
          onCancel={() => {}}
          onConfirm={() => sleep(800)}
          hourCycle={hourCycle}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl
              aria-label="Clock"
              size="sm"
              value={hourCycle}
              onValueChange={(v) => setHourCycle(v as HourCycle)}
              options={[
                { value: "12", label: "12 hour" },
                { value: "24", label: "24 hour" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
