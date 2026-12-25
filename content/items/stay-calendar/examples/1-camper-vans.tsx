"use client";

import { StayCalendar, type Stay, type StayRoom } from "@/components/ui/some-uiux/stay-calendar/stay-calendar";

export const title = "Camper vans";
export const flush = true;

const VANS: readonly StayRoom[] = [
  { id: "olive", name: "Olive", note: "2 beds, a hob", rate: 8900, min: 2 },
  { id: "blue", name: "Blue", note: "4 beds, an awning", rate: 12900, weekendRate: 14900, min: 3 },
  { id: "tin", name: "Tin", note: "2 beds, no stairs", rate: 7450 },
];
const OUT: readonly Stay[] = [
  { room: "olive", from: "2027-07-01", to: "2027-07-05" },
  { room: "olive", from: "2027-07-13", to: "2027-07-20" },
  { room: "blue", from: "2027-07-02", to: "2027-07-09" },
  { room: "tin", from: "2027-07-06", to: "2027-07-08" },
];

export default function CamperVansExample() {
  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:py-10">
      <StayCalendar title="Which van, which nights?" rooms={VANS} taken={OUT} today="2027-07-01" defaultValue={{ room: "blue", from: "2027-07-09", to: "2027-07-13" }} currency="EUR" locale="en-IE" noun="van" />
    </div>
  );
}
