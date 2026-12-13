"use client";

import { useId, useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TimePicker, type HourCycle } from "@/components/ui/some-uiux/time-picker/time-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Time Picker";

function Field({ label, hint, children }: { label: string; hint: ReactNode; children: (id: string, hintId: string) => ReactNode }) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children(id, hintId)}
      <p id={hintId} className="text-[12px] text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export default function TimePickerExample() {
  const [clock, setClock] = useState<"auto" | "12" | "24">("auto");
  const cycle: HourCycle | undefined = clock === "auto" ? undefined : clock === "12" ? 12 : 24;
  const [run, setRun] = useState("02:30");
  const [opens, setOpens] = useState("");
  return (
    <>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field label="Nightly eval run" hint={<>Every 15 minutes in the list. Value: <span className="text-foreground tabular-nums">{run || "none"}</span></>}>
          {(id, hint) => <TimePicker id={id} aria-describedby={hint} hourCycle={cycle} minuteStep={15} value={run} onValueChange={setRun} />}
        </Field>
        <Field label="Deploy window opens" hint={<>Office hours only, 09:00 to 18:00. Value: <span className="text-foreground tabular-nums">{opens || "none"}</span></>}>
          {(id, hint) => <TimePicker id={id} aria-describedby={hint} hourCycle={cycle} min="09:00" max="18:00" minuteStep={5} value={opens} onValueChange={setOpens} />}
        </Field>
        <Field label="Trace starts at" hint="With seconds. Paste “14:05:32” or “2:05 pm”.">
          {(id, hint) => <TimePicker id={id} aria-describedby={hint} hourCycle={cycle} seconds defaultValue="14:05:32" />}
        </Field>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6">
          <Field label="Small" hint="Read-only.">
            {(id, hint) => <TimePicker id={id} aria-describedby={hint} hourCycle={cycle} size="sm" readOnly defaultValue="08:45" />}
          </Field>
          <Field label="Locked" hint="Disabled.">
            {(id, hint) => <TimePicker id={id} aria-describedby={hint} hourCycle={cycle} size="sm" disabled defaultValue="17:00" />}
          </Field>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl
              aria-label="Clock"
              size="sm"
              value={clock}
              onValueChange={(v) => setClock(v as "auto" | "12" | "24")}
              options={[
                { value: "auto", label: "Locale" },
                { value: "12", label: "12-hour" },
                { value: "24", label: "24-hour" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
