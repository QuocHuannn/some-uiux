"use client";

import { WorldClock, type WorldCity } from "@/components/ui/some-uiux/world-clock/world-clock";

export const title = "World Clock";
export const flush = true;

const TEAM: WorldCity[] = [
  { timeZone: "Europe/Lisbon", note: "Inês, design", lat: 38.72, lng: -9.14 },
  { timeZone: "Asia/Kolkata", name: "Bengaluru", note: "Support", lat: 12.97, lng: 77.59, work: ["10:00", "19:00"] },
  { timeZone: "Asia/Ho_Chi_Minh", name: "Đà Nẵng", note: "Workshop", lat: 16.05, lng: 108.2, work: ["08:00", "17:00"] },
  { timeZone: "America/New_York", name: "New York", note: "Dana", lat: 40.71, lng: -74.01 },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <WorldClock label="The team’s clocks" defaultCities={TEAM} />
    </div>
  );
}
