"use client";

import { useState } from "react";
import { TidalGauge } from "@/components/ui/some-uiux/tidal-gauge/tidal-gauge";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tidal Gauge";
export const flush = true;

/** A community garden's rain tank, in litres. Sizes and amounts are invented. */
const CAPACITY = 1200;
const COLOURS = [
  { value: "var(--chart-1)", label: "Accent" },
  { value: "var(--chart-3)", label: "Chart 3" },
  { value: "var(--chart-4)", label: "Chart 4" },
];

export default function TidalGaugeExample() {
  const [litres, setLitres] = useState(744);
  const [colour, setColour] = useState(COLOURS[0]!.value);
  const add = (n: number) => setLitres((l) => Math.min(CAPACITY, Math.max(0, l + n)));

  return (
    <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-6 px-4 py-10">
      <TidalGauge value={litres} max={CAPACITY} label="Rain tank" color={colour} />
      <div className="grid justify-items-center gap-1 text-center">
        <p className="text-[15px] font-semibold tracking-tight">Rain tank, east beds</p>
        <p className="text-[13px] tabular-nums text-muted-foreground" aria-live="polite">
          {litres.toLocaleString("en-US")} of {CAPACITY.toLocaleString("en-US")} litres
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => add(180)}>
          Overnight rain +180 L
        </Button>
        <Button variant="secondary" size="sm" onClick={() => add(-95)}>
          Water the beds −95 L
        </Button>
      </div>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Liquid">
            <SegmentedControl aria-label="Liquid colour" size="sm" options={COLOURS} value={colour} onValueChange={setColour} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
