"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { WorldClock, type WorldCity } from "@/components/ui/some-uiux/world-clock/world-clock";

export const title = "The weeks clocks change";
export const flush = true;

const OFFICES: WorldCity[] = [
  { timeZone: "America/New_York", name: "New York" },
  { timeZone: "Europe/Berlin" },
  { timeZone: "Asia/Dubai" },
];
/** New York changes three weeks before Europe, so for a while it is an hour closer. */
const DAYS = {
  before: new Date("2027-03-08T14:20:00Z"),
  between: new Date("2027-03-17T14:20:00Z"),
  change: new Date("2027-03-28T14:20:00Z"),
  after: new Date("2027-03-30T14:20:00Z"),
};

export default function Example() {
  const [day, setDay] = useState<keyof typeof DAYS>("between");
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-[13px] text-muted-foreground">March 2027, seen from London</p>
        <SegmentedControl
          size="sm"
          aria-label="Day in March 2027"
          value={day}
          onValueChange={(v) => setDay(v as keyof typeof DAYS)}
          options={[
            { value: "before", label: "8th" },
            { value: "between", label: "17th" },
            { value: "change", label: "28th" },
            { value: "after", label: "30th" },
          ]}
        />
      </div>
      <WorldClock key={day} label="Offices" home="Europe/London" now={DAYS[day]} cities={OFFICES} editable={false} locale="en-GB" />
    </div>
  );
}
