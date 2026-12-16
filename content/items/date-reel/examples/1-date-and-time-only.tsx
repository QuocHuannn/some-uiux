"use client";

import { useState } from "react";
import { DateReel } from "@/components/ui/some-uiux/date-reel/date-reel";

export const title = "Date only and time only";
export const flush = true;

const TODAY = new Date(2027, 3, 14);

export default function DateAndTimeOnlyExample() {
  const [birth, setBirth] = useState(new Date(1994, 7, 3));
  return (
    <div className="grid items-start justify-items-center gap-6 px-4 py-10 sm:py-14 lg:grid-cols-2">
      <div className="grid w-full max-w-md gap-2">
        <DateReel mode="date" title="Library card" label="Date of birth" today={TODAY} value={birth} onChange={setBirth} />
        <p className="px-1 text-sm text-muted-foreground">
          Age on the card: <span className="tabular-nums text-foreground">{ageOn(birth, TODAY)}</span>
        </p>
      </div>
      <DateReel mode="time" title="Quiet hours start" label="Quiet hours start" locale="en-GB" hourCycle={24} minuteStep={5} defaultValue={new Date(2027, 3, 14, 22, 30)} className="max-w-md" />
    </div>
  );
}

function ageOn(birth: Date, day: Date) {
  const had = day.getMonth() > birth.getMonth() || (day.getMonth() === birth.getMonth() && day.getDate() >= birth.getDate());
  return day.getFullYear() - birth.getFullYear() - (had ? 0 : 1);
}
