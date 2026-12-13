"use client";

import { useId, useState } from "react";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Date Picker";

type Variant = "field" | "button" | "inline";

export default function DatePickerExample() {
  const id = useId();
  const [variant, setVariant] = useState<Variant>("field");
  const [due, setDue] = useState<Date | null>(null);
  return (
    <div className="flex justify-center py-[52px]">
      <div className="grid w-full max-w-[290px] gap-1.5">
        <label htmlFor={id} className="text-[13px] font-medium">
          Due date
        </label>
        <DatePicker id={id} variant={variant} value={due} onValueChange={setDue} placeholder="Pick or type a date" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as Variant)}
              options={[
                { value: "field", label: "Field" },
                { value: "button", label: "Button" },
                { value: "inline", label: "Inline" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
