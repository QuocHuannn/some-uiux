"use client";

import { useState } from "react";
import { LatchCheckbox, type LatchCheckboxSize } from "@/components/ui/some-uiux/latch-checkbox/latch-checkbox";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Studio shutdown";
export const flush = true;

const STEPS = [
  { id: "faders", label: "Faders down", description: "Every channel at minus infinity before power goes off." },
  { id: "amps", label: "Monitors off first", description: "Speakers before the desk, so nothing thumps." },
  { id: "tape", label: "Session backed up", description: "Copied to the archive drive and checked." },
  { id: "mics", label: "Mics back in their cases" },
];

export default function LatchCheckboxExample() {
  const [done, setDone] = useState<string[]>(["faders"]);
  const [size, setSize] = useState<LatchCheckboxSize>("md");
  const all = done.length === STEPS.length;
  const some = done.length > 0 && !all;
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <fieldset className="grid w-full max-w-sm gap-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <legend className="sr-only">Studio shutdown</legend>
          <LatchCheckbox
            size={size}
            label="Studio shut down"
            checked={all}
            indeterminate={some}
            aria-controls="latch-steps"
            onCheckedChange={() => setDone(all ? [] : STEPS.map((s) => s.id))}
          />
          <div id="latch-steps" className="grid gap-3 border-t border-border ps-4 pt-3 sm:ps-6">
            {STEPS.map((s) => (
              <LatchCheckbox
                key={s.id}
                size={size}
                label={s.label}
                description={s.description}
                checked={done.includes(s.id)}
                onCheckedChange={(v) => setDone((d) => (v ? [...d, s.id] : d.filter((x) => x !== s.id)))}
              />
            ))}
          </div>
        </fieldset>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as LatchCheckboxSize)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
