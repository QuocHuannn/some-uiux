"use client";

import { useState } from "react";
import { OpeningHours, type HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export const title = "Past midnight and holidays";

const HOURS: WeeklyHoursRange[] = [
  { day: "wed", start: "17:00", end: "23:30" },
  { day: "thu", start: "17:00", end: "00:00" },
  { day: "fri", start: "17:00", end: "02:00" },
  { day: "sat", start: "13:00", end: "02:00" },
  { day: "sun", start: "13:00", end: "22:00" },
];
const HOLIDAYS: HolidayHours[] = [
  { from: "2026-12-25", name: "Christmas Day" },
  { from: "2026-12-31", name: "New Year’s Eve", hours: [{ start: "17:00", end: "03:00" }] },
  { from: "2027-01-04", to: "2027-01-12", name: "Winter break" },
];

/** Moments on the bar's own clock in Chicago. */
const MOMENTS = {
  evening: { label: "Fri 21:10", at: "2026-12-18T21:10:00-06:00" },
  late: { label: "Sat 01:20", at: "2026-12-19T01:20:00-06:00" },
  holiday: { label: "25 Dec", at: "2026-12-25T18:00:00-06:00" },
  soon: { label: "Sat 12:35", at: "2026-12-19T12:35:00-06:00" },
} as const;
type Moment = keyof typeof MOMENTS;

export default function PastMidnightExample() {
  const [moment, setMoment] = useState<Moment>("late");
  return (
    <div className="grid justify-items-center gap-6 px-4 py-10">
      <SegmentedControl aria-label="Moment" size="sm" value={moment} onValueChange={(v) => setMoment(v as Moment)} options={(Object.keys(MOMENTS) as Moment[]).map((value) => ({ value, label: MOMENTS[value].label }))} />
      <section aria-labelledby="bar" className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xs">
        <h3 id="bar" className="text-[16px] font-semibold tracking-[-0.01em]">
          The Lamplighter
        </h3>
        <p className="mt-0.5 mb-4 text-[13px] text-muted-foreground">Wine bar, 1406 W 18th Street, Chicago</p>
        <OpeningHours hours={HOURS} holidays={HOLIDAYS} timeZone="America/Chicago" hourCycle={12} now={new Date(MOMENTS[moment].at)} strip zoneNote="never" />
      </section>
    </div>
  );
}
