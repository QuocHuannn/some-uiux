"use client";

import { useState } from "react";
import { DigitalClock } from "@/components/ui/some-uiux/digital-clock/digital-clock";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Digital clock";
export const flush = true;

export default function DigitalClockExample() {
  const [format, setFormat] = useState<"24" | "12">("24");
  const [seconds, setSeconds] = useState(true);
  const [slant, setSlant] = useState(true);
  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:py-16">
        <div className="grid justify-items-center gap-3 rounded-2xl border border-border bg-muted/40 px-6 py-6 shadow-xs sm:px-10 sm:py-8 dark:bg-card">
          <DigitalClock hour12={format === "12"} showSeconds={seconds} slant={slant} label="Local time" className="text-[clamp(2.75rem,13vw,5.5rem)] text-foreground" />
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Local time</p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Format">
            <SegmentedControl
              aria-label="Format"
              size="sm"
              value={format}
              onValueChange={(v) => setFormat(v as "24" | "12")}
              options={[
                { value: "24", label: "24 h" },
                { value: "12", label: "12 h" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Display">
            <Switch checked={seconds} onCheckedChange={setSeconds} label="Seconds" />
            <Switch checked={slant} onCheckedChange={setSlant} label="Slant" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
