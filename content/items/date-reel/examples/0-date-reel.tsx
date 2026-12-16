"use client";

import { useState } from "react";
import { DateReel } from "@/components/ui/some-uiux/date-reel/date-reel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Date Reel";
export const flush = true;

// A fixed reference day keeps the server and the browser on the same reels.
const TODAY = new Date(2027, 3, 14);
const at = (days: number, h: number, m: number) => (today: Date) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, h, m);

const PRESETS = [
  { label: "Before work", value: at(1, 7, 45) },
  { label: "Saturday 10:00", value: (today: Date) => at((6 - today.getDay() + 7) % 7 || 7, 10, 0)(today) },
  { label: "Next week", value: at(7, 17, 30) },
];

type Outcome = "ok" | "fail";

export default function DateReelExample() {
  const [outcome, setOutcome] = useState<Outcome>("ok");
  const [last, setLast] = useState<Date | null>(null);
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <DateReel
          title="Bike service drop-off"
          label="Drop-off time"
          today={TODAY}
          defaultValue={new Date(2027, 3, 16, 17, 30)}
          presets={PRESETS}
          onChange={setLast}
          labels={{ confirm: "Book drop-off", pending: "Booking", done: "Booked", failed: "Try again" }}
          onConfirm={() =>
            new Promise<void>((resolve, reject) => {
              window.setTimeout(() => (outcome === "ok" ? resolve() : reject(new Error("The workshop is full then"))), 900);
            })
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
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last change">
            <span className="text-sm tabular-nums text-muted-foreground">{last ? fmt.format(last) : "None yet"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
