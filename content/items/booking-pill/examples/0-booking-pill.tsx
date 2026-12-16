"use client";

import { useState } from "react";
import { BookingPill, type Booking, type BookingStep } from "@/components/ui/some-uiux/booking-pill/booking-pill";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Booking Pill";
export const flush = true;

const START = "2027-05-03";
const TIMES = ["07:00", "08:00", "09:00", "10:00", "12:00", "13:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

// A made-up court sheet: evenings fill up first, the Saturday is fully booked, and a full four needs a free double court.
function courtFree({ day: date, time, party: players }: Booking) {
  const day = Number(date.slice(8, 10));
  const hour = Number(time.slice(0, 2));
  if (day === 8) return false;
  if ((day * 7 + hour * 3) % 5 === 0) return false;
  if (players === 4 && hour >= 18 && day % 2 === 1) return false;
  return true;
}

type Outcome = "ok" | "taken";

export default function BookingPillExample() {
  const [outcome, setOutcome] = useState<Outcome>("ok");
  const [step, setStep] = useState<BookingStep>("closed");
  const [last, setLast] = useState<Booking | null>(null);

  return (
    <>
      <div className="flex min-h-[26rem] items-end justify-center px-3 pt-10 pb-8">
        <BookingPill
          venue="Riverside Padel Club"
          venueLine="Court 3 · Quay Lane"
          label="Book a court"
          firstDay={START}
          times={TIMES}
          preferredTime="18:00"
          minParty={2}
          maxParty={4}
          defaultParty={4}
          partyNoun={["player", "players"]}
          isOpen={courtFree}
          onStepChange={setStep}
          onConfirm={(b) =>
            new Promise<void>((resolve, reject) =>
              window.setTimeout(() => {
                if (outcome === "taken") reject(new Error("Someone took that court a moment ago. Pick another time."));
                else {
                  setLast(b);
                  resolve();
                }
              }, 900),
            )
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Booking">
            <SegmentedControl
              aria-label="Booking"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "ok", label: "Goes through" },
                { value: "taken", label: "Court taken" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Step">
            <span className="text-sm text-muted-foreground">{step}</span>
          </PanelRow>
          <PanelRow label="Last booking">
            <span className="text-sm tabular-nums text-muted-foreground">{last ? `${last.day} ${last.time}, ${last.party} players` : "None yet"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
