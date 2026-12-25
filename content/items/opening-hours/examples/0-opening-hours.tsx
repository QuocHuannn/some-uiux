"use client";

import { OpeningHours, type HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export const title = "Opening Hours";

const HOURS: WeeklyHoursRange[] = [
  { day: "tue", start: "07:30", end: "13:00" },
  { day: "tue", start: "15:00", end: "18:30" },
  { day: "wed", start: "07:30", end: "13:00" },
  { day: "wed", start: "15:00", end: "18:30" },
  { day: "thu", start: "07:30", end: "13:00" },
  { day: "thu", start: "15:00", end: "18:30" },
  { day: "fri", start: "07:30", end: "13:00" },
  { day: "fri", start: "15:00", end: "18:30" },
  { day: "sat", start: "08:00", end: "16:00" },
  { day: "sun", start: "08:00", end: "12:30" },
];
const HOLIDAYS: HolidayHours[] = [
  { from: "2026-12-24", name: "Christmas Eve", hours: [{ start: "07:00", end: "14:00" }] },
  { from: "2026-12-25", to: "2026-12-26", name: "Christmas" },
  { from: "2027-01-01", name: "New Year’s Day" },
];

export default function OpeningHoursExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <section aria-labelledby="bakery" className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xs">
        <h3 id="bakery" className="text-[16px] font-semibold tracking-[-0.01em]">
          Moinho, bread and cake
        </h3>
        <p className="mt-0.5 mb-4 text-[13px] text-muted-foreground">Rua do Almada 212, Porto</p>
        <OpeningHours hours={HOURS} holidays={HOLIDAYS} timeZone="Europe/Lisbon" locale="en-GB" strip />
      </section>
    </div>
  );
}
