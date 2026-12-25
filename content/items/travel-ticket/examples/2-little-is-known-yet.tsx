"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TravelTicket, type TravelTrip } from "@/components/ui/some-uiux/travel-ticket/travel-ticket";

export const title = "Little is known yet";
export const flush = true;

const FERRY: TravelTrip = {
  id: "ferry-08-2027-06-19",
  kind: "ferry",
  carrier: "Sound Line",
  number: "Crossing 8",
  from: { name: "Port Angeles", time: "2027-06-19T17:20", timeZone: "America/Los_Angeles" },
  to: { name: "Victoria", time: "2027-06-19T18:50", timeZone: "America/Vancouver" },
  passengers: [],
};
const NAMED: TravelTrip = { ...FERRY, gate: "Lane 6", passengers: [{ id: "a", name: "Wilhelmina Featherstonehaugh-Okonkwo", code: "SL8-190627-A41", note: "With a cargo bike and a trailer" }] };

export default function Example() {
  // First nothing, then the timetable, then a name: as a slow booking system tells it.
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step > 1) return;
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 900 : 1800);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <TravelTicket
        trip={[undefined, FERRY, NAMED][step]}
        extra={
          <Button variant="ghost" onClick={() => setStep(0)}>
            Load it again
          </Button>
        }
      />
    </div>
  );
}
