"use client";

import { useState } from "react";
import { DaylightRange } from "@/components/ui/some-uiux/daylight-range/daylight-range";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "A night shift";
export const flush = true;

const NIGHTS = [
  { date: "2027-03-20", label: "20 March" },
  { date: "2027-03-27", label: "27 March" },
  { date: "2027-10-30", label: "30 October" },
];

/** The clocks change on the second and the third night, so the same two times are a different number of hours. */
export default function ANightShiftExample() {
  const [night, setNight] = useState(NIGHTS[1]!.date);
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Night on the ward</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">Hours are paid as they pass, whatever the clock says.</p>
        <SegmentedControl aria-label="Night starting on" className="mb-4 w-full" value={night} onValueChange={setNight} options={NIGHTS.map((n) => ({ value: n.date, label: n.label }))} />
        <DaylightRange label="Your shift" date={night} place={{ lat: 53.55, lon: 9.99 }} timeZone="Europe/Berlin" defaultValue={{ start: "21:30", end: "06:15" }} startLabel="From" endLabel="Until" />
      </div>
    </div>
  );
}
