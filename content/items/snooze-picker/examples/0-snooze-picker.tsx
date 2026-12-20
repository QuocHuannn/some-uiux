"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SnoozePicker } from "@/components/ui/some-uiux/snooze-picker/snooze-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Snooze Picker";
export const flush = true;

/** A greenhouse supplier's order queue: put a late delivery question aside until someone can chase it. */
const ZONES = [
  { value: "", label: "Yours" },
  { value: "Asia/Ho_Chi_Minh", label: "Ho Chi Minh" },
  { value: "America/Chicago", label: "Chicago" },
  { value: "Pacific/Auckland", label: "Auckland" },
];
const CLOCKS = [
  { value: "24", label: "24-hour" },
  { value: "12", label: "12-hour" },
];

export default function SnoozePickerExample() {
  const [until, setUntil] = useState<Date | null>(null);
  const [zone, setZone] = useState("");
  const [clock, setClock] = useState("24");
  return (
    <div className="mx-auto grid w-full max-w-[560px] justify-items-center px-4 py-10">
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-card px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="grid min-w-0 flex-1 basis-56 gap-0.5">
          <span className="truncate text-[13.5px] font-medium">Order 4417 · 60 seed trays</span>
          <span className="text-[12.5px] text-muted-foreground">The courier has not scanned it since Tuesday. Ask the depot again?</span>
        </div>
        <SnoozePicker value={until} onValueChange={setUntil} timeZone={zone || undefined} hourCycle={clock === "12" ? 12 : 24} aria-label="Snooze order 4417" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reader's zone">
            <SegmentedControl aria-label="Reader's time zone" size="sm" options={ZONES} value={zone} onValueChange={setZone} />
          </PanelRow>
          <PanelRow label="Clock">
            <SegmentedControl aria-label="Clock" size="sm" options={CLOCKS} value={clock} onValueChange={setClock} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
