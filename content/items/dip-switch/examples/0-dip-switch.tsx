"use client";

import { useState } from "react";
import { DipSwitch, dipNumber } from "@/components/ui/some-uiux/dip-switch/dip-switch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "File mode";
export const flush = true;

const BITS = [
  { value: "ur", label: "Owner can read" },
  { value: "uw", label: "Owner can write" },
  { value: "ux", label: "Owner can run" },
  { value: "gr", label: "Group can read" },
  { value: "gw", label: "Group can write" },
  { value: "gx", label: "Group can run" },
  { value: "or", label: "Anyone can read" },
  { value: "ow", label: "Anyone can write" },
  { value: "ox", label: "Anyone can run" },
];

const PRESETS: Record<string, string[]> = {
  "644": ["ur", "uw", "gr", "or"],
  "755": ["ur", "uw", "ux", "gr", "gx", "or", "ox"],
  "600": ["ur", "uw"],
};

const letters = (on: string[]) => BITS.map((b) => (on.includes(b.value) ? b.value[1] : "-")).join("");

export default function DipSwitchExample() {
  const [on, setOn] = useState<string[]>(PRESETS["644"]);
  const [tone, setTone] = useState<"red" | "blue" | "black">("red");
  const mode = dipNumber(BITS, on, "msb-first").toString(8).padStart(3, "0");
  const preset = Object.keys(PRESETS).find((k) => k === mode) ?? "";
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="dip-file" className="grid w-full max-w-2xl gap-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 id="dip-file" className="font-mono text-[14px] font-medium">
              deploy/rotate-keys.sh
            </h3>
            <code className="font-mono text-[12.5px] text-muted-foreground">-{letters(on)}</code>
          </header>
          <DipSwitch label="Permissions for rotate-keys.sh" switches={BITS} value={on} onValueChange={setOn} bitOrder="msb-first" groupSize={3} readout="octal" readoutLabel="Mode" tone={tone} name="mode" />
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Preset">
            <SegmentedControl
              aria-label="Preset"
              size="sm"
              value={preset}
              onValueChange={(v) => setOn(PRESETS[v])}
              options={Object.keys(PRESETS).map((k) => ({ value: k, label: k }))}
            />
          </PanelRow>
          <PanelRow label="Housing">
            <SegmentedControl
              aria-label="Housing"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as typeof tone)}
              options={[
                { value: "red", label: "Red" },
                { value: "blue", label: "Blue" },
                { value: "black", label: "Black" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
