"use client";

import { buildSlots } from "@/components/ui/some-uiux/time-slots/slots";
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { BookingCard } from "@/components/ui/some-uiux/blocks/schedule/booking-card";

export const title = "Narrow";

const TZ = "Asia/Ho_Chi_Minh";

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

export default function BookingCardNarrowExample() {
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <BookingCard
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
        onConfirm={() => new Promise((r) => setTimeout(r, 800))}
        hourCycle="12"
      />
    </div>
  );
}
