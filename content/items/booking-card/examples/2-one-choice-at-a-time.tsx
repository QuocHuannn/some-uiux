"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { buildSlots } from "@/components/ui/some-uiux/time-slots/slots";
import { useToday } from "@/components/ui/some-uiux/calendar/calendar";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { BookingCard } from "@/components/ui/some-uiux/blocks/schedule/booking-card";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "One choice at a time";

const TZ = "Asia/Ho_Chi_Minh";

// The workshop is out for lunch, and busy for an hour that moves with the day.
const getSlots = (day: Date, duration: number) => {
  const at = (h: number, m: number) => zonedInstant(TZ, day.getFullYear(), day.getMonth() + 1, day.getDate(), h, m);
  const busy = 9 + (day.getDate() % 3);
  return buildSlots({
    day,
    timeZone: TZ,
    from: "08:30",
    to: "16:30",
    step: 60,
    duration,
    busy: [
      { start: at(12, 0), end: at(13, 0) },
      { start: at(busy, 0), end: at(busy + 1, 0) },
    ],
  });
};

export default function BookingCardGuidedExample() {
  const [run, setRun] = useState(0);
  // Known once the page is there, so the server and the browser draw the same first frame.
  const today = useToday(undefined, TZ);
  return (
    <>
      <div className="mx-auto w-full max-w-[440px]">
        <BookingCard
          key={run}
          layout="guided"
          title="Book a bike service"
          description="Full check and new brake pads, with Minh"
          getSlots={getSlots}
          timeZone={TZ}
          durations={[30, 60]}
          defaultDuration={60}
          recurrences={["none", "monthly"]}
          min={today ?? undefined}
          isDateDisabled={(d) => d.getDay() === 0}
          host={{ name: "Minh" }}
          where={{ label: "The workshop, 12 Bach Dang", detail: "Bring the bike ten minutes early" }}
          notePlaceholder="Noises, wobbles, anything we should look at"
          confirmLabel="Book the service"
          onConfirm={() => new Promise((r) => setTimeout(r, 800))}
          hourCycle="24"
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
