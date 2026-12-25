"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TravelTicket, type TravelTrip } from "@/components/ui/some-uiux/travel-ticket/travel-ticket";

export const title = "Travel Ticket";
export const flush = true;

const FLIGHT: TravelTrip = {
  id: "kestrel-214-2027-03-04",
  kind: "flight",
  carrier: "Kestrel Air",
  number: "KS 214",
  from: { code: "LIS", name: "Lisbon", place: "Terminal 1", time: "2027-03-04T21:35", timeZone: "Europe/Lisbon" },
  to: { code: "HAN", name: "Hanoi", place: "Terminal 2", time: "2027-03-05T18:20", timeZone: "Asia/Ho_Chi_Minh" },
  gate: "14",
  boards: "2027-03-04T20:50",
  reference: "Q7M2XD",
  passengers: [{ id: "ines", name: "Inês Carvalho", seat: "23A", travelClass: "Economy", note: "Vegetarian meal", code: "KS214/2027-03-04/LIS-HAN/23A/Q7M2XD/CARVALHO" }],
};

export default function Example() {
  const [trip, setTrip] = useState(FLIGHT);
  const patch = (p: Partial<TravelTrip>) => setTrip((t) => ({ ...t, ...p }));
  const moved = trip.gate !== FLIGHT.gate;
  const late = !!trip.from.expected;
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <div role="group" aria-label="What the airline sends" className="mb-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[13px] text-muted-foreground">What the airline sends</span>
        <Button variant="secondary" size="sm" disabled={moved} onClick={() => patch({ gate: "9B" })}>
          New gate
        </Button>
        <Button variant="secondary" size="sm" disabled={late} onClick={() => patch({ from: { ...trip.from, expected: "2027-03-04T22:15" }, to: { ...trip.to, expected: "2027-03-05T18:45" }, message: "The aircraft came in late from Madeira. We make up some of it on the way." })}>
          Delay
        </Button>
        <Button variant="secondary" size="sm" disabled={trip.status === "boarding"} onClick={() => patch({ status: "boarding" })}>
          Boarding
        </Button>
        <Button variant="secondary" size="sm" disabled={trip.status === "cancelled"} onClick={() => patch({ status: "cancelled", message: "Not flying tonight. You are booked on KS 216 tomorrow at 09:20; the new pass is in your mail." })}>
          Cancel
        </Button>
        <Button variant="ghost" size="sm" disabled={trip === FLIGHT} onClick={() => setTrip(FLIGHT)}>
          Start again
        </Button>
      </div>
      <TravelTicket trip={trip} locale="en-GB" />
    </div>
  );
}
