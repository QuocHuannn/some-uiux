"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { CronInput, type CronChange } from "@/components/ui/some-uiux/cron-input/cron-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cron Input";

export default function CronInputExample() {
  const [clock, setClock] = useState<"locale" | "12" | "24">("24");
  const [value, setValue] = useState("*/15 9-17 * * 1-5");
  const [change, setChange] = useState<CronChange | null>(null);
  const cycle = clock === "locale" ? undefined : clock === "12" ? 12 : 24;
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg gap-3 p-4 sm:p-5">
        <FormField label="Sync the warehouse feed" hint="Standard cron: minute, hour, day of the month, month, weekday.">
          <CronInput
            value={value}
            onValueChange={(v, c) => {
              setValue(v);
              setChange(c);
            }}
            defaultTimeZone="Europe/Amsterdam"
            hourCycle={cycle}
          />
        </FormField>
        <p className="text-[12px] text-muted-foreground">
          onValueChange: <code className="font-mono text-foreground">{JSON.stringify(value)}</code>, valid <code className="font-mono text-foreground">{String(change?.valid ?? true)}</code>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl aria-label="Clock" size="sm" value={clock} onValueChange={(v) => setClock(v as typeof clock)} options={[{ value: "locale", label: "Locale" }, { value: "12", label: "12-hour" }, { value: "24", label: "24-hour" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
