"use client";

import { useId, useState } from "react";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Date Picker";

/** One date in two shapes: what is typed in the field shows in the calendar, and a day picked there fills the field. */
export default function DatePickerExample() {
  const id = useId();
  const [variant, setVariant] = useState<"field" | "button">("field");
  const [due, setDue] = useState<Date | null>(null);
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-4 md:flex-row md:items-start md:gap-10 md:py-8">
      <div className="grid w-full max-w-[290px] gap-1.5">
        <label htmlFor={id} className="text-[13px] font-medium">
          Due date
        </label>
        <DatePicker id={id} variant={variant} value={due} onValueChange={setDue} placeholder="Pick or type a date" />
        <p className="text-[13px] leading-relaxed text-muted-foreground">Try “next fri”, “20/11” or “in 3 days”, then Enter.</p>
      </div>
      <DatePicker variant="inline" value={due} onValueChange={setDue} aria-label="Due date, as a calendar" className="max-w-full" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Field">
            <SegmentedControl
              aria-label="Field"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "field" | "button")}
              options={[
                { value: "field", label: "To type in" },
                { value: "button", label: "A button" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
