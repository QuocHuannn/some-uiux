"use client";

import { useState } from "react";
import { DaylightRange } from "@/components/ui/some-uiux/daylight-range/daylight-range";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "A cabin in the north";
export const flush = true;

const DAYS = [
  { date: "2027-01-10", label: "January" },
  { date: "2027-03-14", label: "March" },
  { date: "2027-06-21", label: "June" },
];

export default function ACabinInTheNorthExample() {
  const [day, setDay] = useState(DAYS[2]!.date);
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">When will you be out walking?</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">A cabin near Tromsø. We light the stove an hour before you are back.</p>
        <SegmentedControl aria-label="Month" className="mb-4 w-full" value={day} onValueChange={setDay} options={DAYS.map((d) => ({ value: d.date, label: d.label }))} />
        <DaylightRange label="Your walk" date={day} place={{ lat: 69.65, lon: 18.96 }} timeZone="Europe/Oslo" defaultValue={{ start: "11:00", end: "15:00" }} step={30} hourCycle={12} startLabel="Leave" endLabel="Return" />
      </div>
    </div>
  );
}
