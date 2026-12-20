"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { RecurrenceEditor } from "@/components/ui/some-uiux/recurrence-editor/recurrence-editor";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Awkward rules";

const CASES = {
  day31: { label: "The 31st", rule: "FREQ=MONTHLY", start: "2027-01-31T08:00", zone: "Asia/Ho_Chi_Minh", skips: [] as string[] },
  lastWeekday: { label: "Last weekday", rule: "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", start: "2027-01-29T16:00", zone: "Europe/Lisbon", skips: [] },
  leap: { label: "29 February", rule: "FREQ=YEARLY", start: "2028-02-29T12:00", zone: "Australia/Adelaide", skips: [] },
  friday13: { label: "Friday 13th", rule: "FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13", start: "2027-01-01T19:00", zone: "America/Chicago", skips: [] },
  skips: { label: "Count + skips", rule: "FREQ=WEEKLY;BYDAY=MO;COUNT=6", start: "2027-03-01T09:00", zone: "Europe/Berlin", skips: ["2027-03-15", "2027-04-05"] },
  spring: { label: "02:30 in New York", rule: "FREQ=DAILY;COUNT=4", start: "2027-03-13T02:30", zone: "America/New_York", skips: [] },
  hourly: { label: "Hourly", rule: "FREQ=HOURLY;INTERVAL=4", start: "2027-01-04T09:00", zone: "UTC", skips: [] },
};
type Case = keyof typeof CASES;

export default function AwkwardRulesExample() {
  const [pick, setPick] = useState<Case>("day31");
  const c = CASES[pick];
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg gap-3 p-4 sm:p-5">
        <FormField label="Repeat">
          {/* Keyed by case, so each one starts from its own rule, start, zone and skipped dates. */}
          <RecurrenceEditor key={pick} defaultValue={c.rule} defaultStart={c.start} defaultTimeZone={c.zone} defaultExdates={c.skips} hourCycle={24} preview={4} />
        </FormField>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rule">
            <SegmentedControl aria-label="Rule" size="sm" value={pick} onValueChange={(v) => setPick(v as Case)} options={(Object.keys(CASES) as Case[]).map((k) => ({ value: k, label: CASES[k].label }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
