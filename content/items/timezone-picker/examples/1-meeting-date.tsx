"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { TimezonePicker, formatOffset, offsetAt } from "@/components/ui/some-uiux/timezone-picker/timezone-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Offsets on a date";

// Fixed instants, so the offsets shown are the ones in force on that day, not today's.
const DATES = {
  jan: { label: "15 January", at: Date.UTC(2027, 0, 15, 15) },
  jul: { label: "15 July", at: Date.UTC(2027, 6, 15, 15) },
};
const ZONES = ["America/New_York", "Europe/London", "Australia/Sydney", "Asia/Tokyo", "America/Phoenix", "Europe/Berlin"];

export default function MeetingDateExample() {
  const [when, setWhen] = useState<keyof typeof DATES>("jul");
  const [zone, setZone] = useState("America/New_York");
  const at = DATES[when].at;
  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-5">
        <FormField label="Host's zone" hint={<>Offsets as they will be on {DATES[when].label} 2027, daylight saving included.</>}>
          <TimezonePicker value={zone} onValueChange={setZone} timeZones={ZONES} at={at} groupBy="none" showDeviceZone={false} hourCycle={24} />
        </FormField>
        <p className="text-[12.5px] text-muted-foreground">
          {zone.replace(/_/g, " ")} is <span className="font-medium text-foreground tabular-nums">{formatOffset(offsetAt(at, zone))}</span> on {DATES[when].label}.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Meeting on">
            <SegmentedControl aria-label="Meeting on" size="sm" value={when} onValueChange={(v) => setWhen(v as keyof typeof DATES)} options={[{ value: "jan", label: "15 Jan" }, { value: "jul", label: "15 Jul" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
