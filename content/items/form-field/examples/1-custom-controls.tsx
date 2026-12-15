"use client";

import { useState } from "react";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField, useFormField } from "@/components/ui/some-uiux/form-field/form-field";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Custom controls";

const TIERS = ["Fast", "Balanced", "Deep"];

/** A custom control: it reads its id and aria wiring from the FormField around it. */
function TierPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const field = useFormField();
  return (
    <div role="radiogroup" aria-labelledby={field ? `${field.id}-label` : undefined} aria-describedby={field?.["aria-describedby"]} aria-invalid={field?.["aria-invalid"]} id={field?.id} className="flex gap-1.5">
      {TIERS.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          disabled={field?.disabled}
          onClick={() => onChange(t)}
          className={cn(
            "h-8 flex-1 cursor-pointer rounded-[9px] text-[13px] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] transition-[background-color,box-shadow,color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50",
            value === t ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            field?.["aria-invalid"] && value !== t && "shadow-[0_0_0_1px_rgb(239_68_68/0.6)]",
            focusRing,
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

const ERRORS = [
  { value: "off", label: "Off" },
  { value: "short", label: "Short" },
  { value: "long", label: "Long" },
];

export default function CustomControlsExample() {
  const [errors, setErrors] = useState("short");
  const [tier, setTier] = useState("Balanced");
  const [limit, setLimit] = useState<number | null>(40);
  const long = errors === "long";
  const on = errors !== "off";

  return (
    <>
      <div className="mx-auto grid w-full max-w-sm gap-2 p-5">
        <FormField
          label="Monthly run limit"
          hint="Runs above the limit wait for an admin."
          warning={on ? (long ? "The limit is below what your agents used last month (52 runs). New runs would queue from the first week of the month." : "Below last month's 52 runs.") : undefined}
        >
          {(control) => <NumberField {...control} value={limit} onValueChange={setLimit} min={0} max={500} step={5} />}
        </FormField>
        <FormField label="Reasoning tier" id="tier" hint="Deep is slower and costs more per run." error={on ? (long ? "Deep is not included in the Starter plan. Upgrade, or choose Fast or Balanced for now." : "Not in your plan.") : undefined}>
          {() => <TierPicker value={tier} onChange={setTier} />}
        </FormField>
        <FormField label="Webhook" optional success={on ? undefined : "Reachable, answered in 120ms."} hint="We post each finished run here." error={on ? "No answer from this address in 10s." : undefined}>
          <Input type="url" defaultValue="https://hooks.example.com/runs" />
        </FormField>
        <p className="rounded-[8px] bg-muted/60 px-2.5 py-2 text-[12px] text-muted-foreground">Switch the messages on and off: one-line messages swap in place and this box does not move. Long ones glide it down. The run limit only warns, so its field stays valid.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Errors">
            <SegmentedControl aria-label="Errors" size="sm" value={errors} onValueChange={setErrors} options={ERRORS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
