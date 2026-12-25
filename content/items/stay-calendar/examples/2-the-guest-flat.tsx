"use client";

import { StayCalendar, type Stay, type StayRoom } from "@/components/ui/some-uiux/stay-calendar/stay-calendar";

export const title = "The guest flat";
export const flush = true;

const FLAT: readonly StayRoom[] = [{ id: "flat", name: "Guest flat", note: "Ground floor", rate: 2500 }];
const BOOKED: readonly Stay[] = [
  { room: "flat", from: "2027-02-26", to: "2027-03-01" },
  { room: "flat", from: "2027-03-04", to: "2027-03-05" },
];

export default function TheGuestFlatExample() {
  return (
    <div className="mx-auto w-full max-w-xl px-3 py-6 sm:py-10">
      <StayCalendar title="Guest flat, for visitors of the house" rooms={FLAT} taken={BOOKED} today="2027-02-24" nights={10} ahead={60} currency="EUR" locale="en-IE" noun="flat" />
    </div>
  );
}
