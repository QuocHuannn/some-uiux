"use client";

import { useState } from "react";
import { Compass, windOf } from "@/components/ui/some-uiux/compass/compass";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Compass";
export const flush = true;

/** Rough share of the best output for a panel facing `az` in the northern hemisphere: south is best, north worst. */
const yieldAt = (az: number) => Math.round(79 + 21 * Math.cos(((az - 180) * Math.PI) / 180));

export default function CompassExample() {
  const [azimuth, setAzimuth] = useState(205);
  const [liquid, setLiquid] = useState<"0.2" | "0.6" | "1">("0.6");
  const share = yieldAt(azimuth);
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="cp-roof" className="grid w-full max-w-md gap-5 rounded-xl border border-border bg-card p-4 shadow-xs sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
          <div className="grid gap-3 sm:order-2 sm:w-44">
            <div>
              <h3 id="cp-roof" className="text-[14px] font-medium">
                Which way does the roof face?
              </h3>
              <p className="text-[12.5px] text-muted-foreground">Turn the dial to the direction the panels will face.</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-1">
              <div>
                <dt className="text-muted-foreground">Facing</dt>
                <dd className="text-[15px] font-medium capitalize">{windOf(azimuth).long}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Expected output</dt>
                <dd className="text-[15px] font-medium tabular-nums">{share}% of the best</dd>
              </div>
            </dl>
          </div>
          <div className="flex justify-center sm:order-1">
            <Compass label="Roof direction" value={azimuth} onValueChange={setAzimuth} damping={Number(liquid)} className="max-w-[240px]" />
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Liquid">
            <SegmentedControl
              aria-label="Liquid"
              size="sm"
              value={liquid}
              onValueChange={(v) => setLiquid(v as typeof liquid)}
              options={[
                { value: "0.2", label: "Thin" },
                { value: "0.6", label: "Standard" },
                { value: "1", label: "Thick" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Point to">
            <SegmentedControl
              aria-label="Point to"
              size="sm"
              value={String(azimuth)}
              onValueChange={(v) => setAzimuth(Number(v))}
              options={[
                { value: "90", label: "East" },
                { value: "180", label: "South" },
                { value: "270", label: "West" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
