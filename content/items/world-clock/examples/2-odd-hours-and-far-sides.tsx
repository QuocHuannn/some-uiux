"use client";

import { useEffect, useState } from "react";
import { WorldClock, type WorldCity } from "@/components/ui/some-uiux/world-clock/world-clock";

export const title = "Odd hours and far sides";
export const flush = true;

/** Quarter hours, a day ahead and a day behind, and a town where the sun does not set in June. */
const STATIONS: WorldCity[] = [
  { timeZone: "Asia/Kathmandu", note: "+5:45", lat: 27.72, lng: 85.32 },
  { timeZone: "Pacific/Kiritimati", note: "First to see the day", lat: 1.87, lng: -157.43 },
  { timeZone: "Pacific/Pago_Pago", note: "Last to see it", lat: -14.28, lng: -170.7 },
  { timeZone: "Australia/Lord_Howe", name: "Lord Howe Island", note: "Changes by half an hour", lat: -31.55, lng: 159.08 },
  { timeZone: "Europe/Oslo", name: "Tromsø", note: "Sun at midnight", lat: 69.65, lng: 18.96 },
];

export default function Example() {
  // The list as it comes from a server, a moment later.
  const [cities, setCities] = useState<WorldCity[]>([]);
  useEffect(() => {
    const t = setTimeout(() => setCities(STATIONS), 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <WorldClock label="Weather stations" home="Asia/Ho_Chi_Minh" now={new Date("2027-06-21T11:40:00Z")} cities={cities} onCitiesChange={setCities} hourCycle={24} />
    </div>
  );
}
