"use client";

import { useState } from "react";
import { Calendar, useToday } from "@/components/ui/some-uiux/calendar/calendar";
import { addDays } from "@/components/ui/some-uiux/calendar/calendar-utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Today in another time zone";

const BAKERIES = [
  { value: "Pacific/Auckland", label: "Auckland" },
  { value: "Europe/Lisbon", label: "Lisbon" },
  { value: "Pacific/Honolulu", label: "Honolulu" },
];
const long = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

export default function TodayInAnotherZoneExample() {
  const [zone, setZone] = useState("Pacific/Auckland");
  const [picked, setPicked] = useState<Date | null>(null);
  // Null until the page has mounted: the server cannot know the time.
  const today = useToday(undefined, zone);
  const city = BAKERIES.find((b) => b.value === zone)!.label;
  // The bakery needs a day's notice, counted from its own day. A day picked for another bakery may be too soon here.
  const first = today ? addDays(today, 1) : undefined;
  const day = picked && first && picked >= first ? picked : null;

  return (
    <div className="grid justify-items-center gap-4 py-4">
      <SegmentedControl aria-label="Bakery" size="sm" value={zone} onValueChange={setZone} options={BAKERIES} />
      <Calendar key={zone} mode="single" timeZone={zone} locale="en-US" min={first} value={day ? { from: day } : null} onValueChange={(v) => setPicked(v.from)} />
      <p aria-live="polite" className="min-h-10 max-w-[17.5rem] text-center text-[13px] leading-5 text-muted-foreground">
        {today && (
          <>
            It is <span className="text-foreground">{long.format(today)}</span> in {city}.{" "}
            {day ? (
              <>
                Your bread is ready on <span className="text-foreground">{long.format(day)}</span>.
              </>
            ) : (
              "Orders open a day ahead."
            )}
          </>
        )}
      </p>
    </div>
  );
}
