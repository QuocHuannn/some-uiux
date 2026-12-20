"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { RecurrenceEditor } from "@/components/ui/some-uiux/recurrence-editor/recurrence-editor";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Recurrence Editor";

export default function RecurrenceEditorExample() {
  const [clock, setClock] = useState<"locale" | "12" | "24">("24");
  const [rule, setRule] = useState("FREQ=WEEKLY;BYDAY=TU,TH");
  const [start, setStart] = useState("2027-01-05T10:30");
  const [skips, setSkips] = useState<string[]>([]);
  const cycle = clock === "locale" ? undefined : clock === "12" ? 12 : 24;
  return (
    <>
      <div className="mx-auto grid w-full max-w-lg gap-3 p-4 sm:p-5">
        <FormField label="Repeat the design review">
          <RecurrenceEditor value={rule} onValueChange={setRule} start={start} onStartChange={setStart} exdates={skips} onExdatesChange={setSkips} defaultTimeZone="Europe/Berlin" hourCycle={cycle} />
        </FormField>
        <p className="text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
          Saved: <code className="font-mono text-foreground">{rule}</code> from <code className="font-mono text-foreground">{start}</code>
          {skips.length > 0 && (
            <>
              , skipping <code className="font-mono text-foreground">{skips.join(", ")}</code>
            </>
          )}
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
