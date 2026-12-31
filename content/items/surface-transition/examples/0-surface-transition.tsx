"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SurfaceTransition, type SurfaceVariant } from "@/components/ui/some-uiux/surface-transition/surface-transition";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Surface Transition";
export const flush = true;

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const TAKEN = [
  { from: 9, to: 10.5 },
  { from: 14, to: 15.5 },
];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const COLS = 104;
const ROWS = 30;

/** A small landscape in two tones, the way electronic paper draws one: the sun is up, or it is down behind the hills. */
function dithered(day: boolean): string {
  let d = "";
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const hill = 19 + 4 * Math.sin(x / 13 + 1) + 2.2 * Math.sin(x / 5.5);
      const near = 25 + 2.5 * Math.sin(x / 17 + 4);
      const sun = Math.hypot(x - (day ? 74 : 30), y - (day ? 9 : 8));
      let dark = day ? 0.06 + (0.34 * y) / ROWS : 0.92 - (0.5 * y) / ROWS;
      if (sun < 6.5) dark = day ? 0.95 : 0;
      else if (sun < 13) dark = day ? dark + 0.2 * (1 - (sun - 6.5) / 6.5) : dark - 0.55 * (1 - (sun - 6.5) / 6.5);
      if (y > hill) dark = 0.38 + (y - hill) * 0.045;
      if (y > near) dark = 0.96;
      if (dark > (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
}
const SKY = { day: dithered(true), night: dithered(false) };

function Day({ booked }: { booked: boolean }) {
  const blocks = booked ? [...TAKEN, { from: 11.75, to: 12.25, now: true }] : TAKEN;
  const at = (h: number) => `${((h - 9) / 8) * 100}%`;
  return (
    <div>
      <div className="relative h-7 overflow-hidden rounded-md bg-muted forced-colors:forced-color-adjust-none">
        {blocks.map((b) => (
          <span key={b.from} className={"now" in b ? "absolute inset-y-0 rounded-sm bg-foreground" : "absolute inset-y-0 rounded-sm bg-foreground/25"} style={{ left: at(b.from), width: `${((b.to - b.from) / 8) * 100}%` }} />
        ))}
        <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: at(11.75) }} />
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tabular-nums">
        {HOURS.filter((h) => h % 2).map((h) => (
          <span key={h}>{h}:00</span>
        ))}
      </div>
    </div>
  );
}

export default function SurfaceTransitionExample() {
  const [booked, setBooked] = useState(false);
  const [variant, setVariant] = useState<SurfaceVariant>("dither");

  return (
    <>
      <div className="flex min-h-[35rem] items-center justify-center px-4 py-10">
        <SurfaceTransition
          transitionKey={booked ? "booked" : "free"}
          variant={variant}
          announce={booked ? "Linden is booked until 12:15." : "Linden is free."}
          className="w-full max-w-[360px] rounded-3xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.05),0_18px_40px_-24px_rgb(0_0_0/0.3)]"
        >
          <svg viewBox={`0 0 ${COLS} ${ROWS}`} aria-hidden="true" shapeRendering="crispEdges" fill="currentColor" className="block w-full rounded-t-[inherit] bg-card text-foreground dark:bg-[color-mix(in_oklab,var(--foreground)_80%,var(--background))] dark:text-background">
            <path d={booked ? SKY.night : SKY.day} />
          </svg>
          <div className="flex flex-col gap-6 p-6">
            <div className="flex items-baseline justify-between text-[13px]">
              <p className="font-medium">Linden</p>
              <p className="text-muted-foreground tabular-nums">Thu, 11:45</p>
            </div>
            <div>
              <h3 className="text-[40px] leading-none font-semibold tracking-tight">{booked ? "In use" : "Free"}</h3>
              <p className="mt-2 text-[14px] text-muted-foreground">{booked ? "Budget review, until 12:15" : "Until 14:00, seats six"}</p>
            </div>
            <Day booked={booked} />
            {booked ? (
              <div className="grid grid-cols-2 gap-2">
                <Button size="lg" variant="secondary">
                  Add 15 min
                </Button>
                <Button size="lg" data-autofocus onClick={() => setBooked(false)}>
                  End now
                </Button>
              </div>
            ) : (
              <Button size="lg" data-autofocus onClick={() => setBooked(true)}>
                Book 30 minutes
              </Button>
            )}
          </div>
        </SurfaceTransition>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Material">
            <SegmentedControl
              aria-label="Material"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as SurfaceVariant)}
              options={[
                { value: "dither", label: "Dither" },
                { value: "ember", label: "Ember" },
                { value: "signal", label: "Signal" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
