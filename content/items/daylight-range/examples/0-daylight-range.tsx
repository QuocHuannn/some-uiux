"use client";

import { useState } from "react";
import { DaylightRange, type DaylightDetails } from "@/components/ui/some-uiux/daylight-range/daylight-range";

export const title = "Daylight Range";
export const flush = true;

/** Kayaks go out at €9 an hour, and lights are only needed when part of the trip is in the dark. */
export default function DaylightRangeExample() {
  const [trip, setTrip] = useState<DaylightDetails>({ minutes: 210, daylight: 210, nextDay: false });
  const dark = trip.minutes - trip.daylight;
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Two kayaks, Saturday 18 September</h3>
        <p className="mt-1 mb-4 text-[13px] text-muted-foreground">From the slipway in Setúbal.</p>
        <DaylightRange label="Time on the water" date="2027-09-18" place={{ lat: 38.52, lon: -8.89 }} timeZone="Europe/Lisbon" defaultValue={{ start: "16:00", end: "19:30" }} minLength={60} startLabel="Out" endLabel="Back" onValueChange={(_, details) => setTrip(details)} />
        <div className="mt-4 flex items-baseline justify-between gap-4 border-t pt-3.5 text-[13.5px]">
          <span className="text-muted-foreground">{dark > 0 ? "With a light for each kayak" : "No lights needed"}</span>
          <span className="font-medium tabular-nums">€{((trip.minutes / 60) * 18 + (dark > 0 ? 6 : 0)).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
