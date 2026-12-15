"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LensRange, type LensRangeValue } from "@/components/ui/some-uiux/lens-range/lens-range";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Lens Range";

/** Paces in seconds per kilometre. */
const STOPS = [
  { value: 270, label: "Race" },
  { value: 300, label: "Tempo" },
  { value: 360, label: "Easy" },
];
/** Made-up average paces of the last sixteen runs, in seconds per kilometre. */
const RUNS = [352, 341, 298, 365, 330, 312, 287, 371, 349, 305, 338, 362, 279, 344, 326, 358];
const MILE = 1.609344;

const clock = (seconds: number) => {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function LensRangeExample() {
  const [zone, setZone] = useState<LensRangeValue>([315, 350]);
  const [unit, setUnit] = useState("km");
  const [stops, setStops] = useState("on");
  const [state, setState] = useState("default");
  const perMile = unit === "mi";
  const format = (v: number) => clock(perMile ? v * MILE : v);
  const hits = RUNS.filter((r) => r >= zone[0] && r <= zone[1]).length;

  return (
    <>
      <div className="mx-auto w-full max-w-[460px] px-4 py-10">
        <div className="grid gap-5 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-0.5">
              <span className="text-[15px] font-semibold">Saturday long run</span>
              <span className="text-[13px] text-muted-foreground">Target pace, per {perMile ? "mile" : "kilometre"}</span>
            </div>
            <SegmentedControl
              aria-label="Distance unit"
              size="sm"
              value={unit}
              onValueChange={setUnit}
              options={[
                { value: "km", label: "min/km" },
                { value: "mi", label: "min/mi" },
              ]}
            />
          </div>
          <LensRange
            label="Pace zone"
            min={240}
            max={420}
            step={5}
            largeStep={30}
            value={zone}
            onValueChange={setZone}
            presets={stops === "on" ? STOPS : undefined}
            formatValue={format}
            thumbLabels={["Fastest pace", "Slowest pace"]}
            disabled={state === "disabled"}
          />
          <p className="border-t pt-4 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {hits} of {RUNS.length}
            </span>{" "}
            recent runs were paced inside this zone.
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Presets">
            <SegmentedControl
              aria-label="Presets"
              size="sm"
              value={stops}
              onValueChange={setStops}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={setState}
              options={[
                { value: "default", label: "Default" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
