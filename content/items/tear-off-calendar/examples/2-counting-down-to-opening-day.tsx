"use client";

import { useEffect, useState } from "react";
import { dayNumber, TearOffCalendar } from "@/components/ui/some-uiux/tear-off-calendar/tear-off-calendar";

export const title = "Counting down to opening day";

const OPENING = "2027-03-27";
const line = (date: string) => {
  const n = dayNumber(OPENING) - dayNumber(date);
  return n === 1 ? "Tomorrow we open. Come hungry." : `${n} days until the bakery opens`;
};

export default function Example() {
  // Kept by the page, and here only a moment after the calendar.
  const [date, setDate] = useState<string>();
  useEffect(() => {
    const t = setTimeout(() => setDate("2027-03-23"), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-col items-center gap-3 px-4 pt-6 pb-10">
      <TearOffCalendar date={date ?? "2027-03-23"} onDateChange={setDate} notes={line} min="2027-03-22" max="2027-03-26" end="We are open. The first loaf is on us." width={220} />
      <p className="text-[13px] text-muted-foreground tabular-nums">The page keeps {date ?? "nothing yet"}</p>
    </div>
  );
}
