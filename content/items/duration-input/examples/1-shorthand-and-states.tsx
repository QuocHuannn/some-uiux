"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { DurationInput, type DurationUnit } from "@/components/ui/some-uiux/duration-input/duration-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Shorthand and states";

const UNITS: Record<string, DurationUnit[]> = { hm: ["h", "m"], dhm: ["d", "h", "m"], ms: ["m", "s", "ms"], w: ["w", "d"] };
const STATES = ["default", "invalid", "read-only", "disabled"] as const;

export default function ShorthandExample() {
  const [units, setUnits] = useState("hm");
  const [state, setState] = useState<(typeof STATES)[number]>("default");
  const [value, setValue] = useState<number | null>(null);
  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-5">
        <FormField label="Cooldown" hint="Type 90m or 1h30m into the first segment, or paste 1:30, 1.5h, 2 days 3 hours or PT1H30M." error={state === "invalid" ? "Cooldown must be shorter than the run window." : undefined} disabled={state === "disabled"}>
          <DurationInput key={units} value={value} onValueChange={setValue} units={UNITS[units]} readOnly={state === "read-only"} />
        </FormField>
        <p className="text-[12px] text-muted-foreground">
          onValueChange: <code className="font-mono text-foreground">{value ?? "null"}</code>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Units">
            <SegmentedControl aria-label="Units" size="sm" value={units} onValueChange={setUnits} options={[{ value: "hm", label: "h m" }, { value: "dhm", label: "d h m" }, { value: "ms", label: "m s ms" }, { value: "w", label: "w d" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as (typeof STATES)[number])} options={STATES.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
