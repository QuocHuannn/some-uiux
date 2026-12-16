"use client";

import { useState } from "react";
import { TimeDial, type TimeDialCity } from "@/components/ui/some-uiux/time-dial/time-dial";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Time Dial";
export const flush = true;

// UTC offsets for a week in late January (Auckland is on summer time then).
const CITIES: TimeDialCity[] = [
  { id: "han", name: "Hanoi", code: "HAN", utcOffset: 420 },
  { id: "ber", name: "Berlin", code: "BER", utcOffset: 60 },
  { id: "nbo", name: "Nairobi", code: "NBO", utcOffset: 180 },
  { id: "akl", name: "Auckland", code: "AKL", utcOffset: 780 },
];

type Cycle = "12" | "24";

export default function TimeDialExample() {
  const [cycle, setCycle] = useState<Cycle>("12");
  const [value, setValue] = useState(3 * 60 + 30);
  const hh = Math.floor(((value % 1440) + 1440) % 1440 / 60);
  const mm = String(((value % 60) + 60) % 60).padStart(2, "0");

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <TimeDial cities={CITIES} label="Release window" value={value} onValueChange={setValue} hourCycle={cycle === "12" ? 12 : 24} weekday={4} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl
              aria-label="Clock"
              size="sm"
              value={cycle}
              onValueChange={(v) => setCycle(v as Cycle)}
              options={[
                { value: "12", label: "12-hour" },
                { value: "24", label: "24-hour" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Stored value">
            <span className="text-sm tabular-nums text-muted-foreground">
              {value} min · {String(hh).padStart(2, "0")}:{mm} UTC
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
