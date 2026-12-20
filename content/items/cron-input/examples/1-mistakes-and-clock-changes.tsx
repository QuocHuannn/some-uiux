"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { CronInput } from "@/components/ui/some-uiux/cron-input/cron-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Mistakes and clock changes";

const TRIES = [
  { value: "30 2 * * *", label: "02:30 daily" },
  { value: "30 1 * * *", label: "01:30 daily" },
  { value: "30 * * * *", label: "Hourly :30" },
  { value: "0 0 30 2 *", label: "30 February" },
  { value: "0 22-2 * * *", label: "Wrapped range" },
  { value: "0 0 L * *", label: "Quartz L" },
  { value: "0 0 9 * * 1", label: "Six fields" },
  { value: "0 0 13 * 5", label: "13th or Friday" },
];
// Midnight on the night each clock change happens in New York in 2027, so the moved and merged runs show.
const FROM = { spring: Date.UTC(2027, 2, 14, 5), fall: Date.UTC(2027, 10, 7, 4) };

export default function MistakesExample() {
  const [value, setValue] = useState(TRIES[0]!.value);
  const [season, setSeason] = useState<keyof typeof FROM>("spring");
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg gap-3 p-4 sm:p-5">
        <FormField label="Nightly backup" hint="Runs listed from midnight on the night the clocks change in New York.">
          <CronInput value={value} onValueChange={setValue} timeZone="America/New_York" zonePicker={false} presets={false} from={FROM[season]} runs={4} hourCycle={24} />
        </FormField>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Try">
            <SegmentedControl aria-label="Try an expression" size="sm" value={TRIES.some((t) => t.value === value) ? value : ""} onValueChange={setValue} options={TRIES} />
          </PanelRow>
          <PanelRow label="Clocks">
            <SegmentedControl aria-label="Clock change" size="sm" value={season} onValueChange={(v) => setSeason(v as keyof typeof FROM)} options={[{ value: "spring", label: "Spring forward" }, { value: "fall", label: "Fall back" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
