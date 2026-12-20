"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FloatingLabelInput, type FloatingLabelPlacement } from "@/components/ui/some-uiux/floating-label/floating-label";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Floating Label";
export const flush = true;

const PLACEMENTS = [
  { value: "inside", label: "Inside" },
  { value: "above", label: "Above" },
];
const STATES = [
  { value: "on", label: "Enabled" },
  { value: "off", label: "Disabled" },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function FloatingLabelExample() {
  const [placement, setPlacement] = useState<FloatingLabelPlacement>("inside");
  const [enabled, setEnabled] = useState("on");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState(false);
  const [booked, setBooked] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const nameError = checked && !name.trim() ? "Add the name the plot goes under." : undefined;
  const emailError = checked && !EMAIL.test(email.trim()) ? (email.trim() ? "That address is missing a part, like the dot after the @." : "Add an email so we can send the plot map.") : undefined;
  const disabled = enabled === "off";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (!name.trim()) return nameRef.current?.focus();
    if (!EMAIL.test(email.trim())) return emailRef.current?.focus();
    setBooked(name.trim());
  };

  return (
    <div className="mx-auto grid w-full max-w-[400px] gap-3 px-4 py-10">
      <form noValidate onSubmit={submit} className="grid gap-1 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="mb-3 grid gap-1">
          <h3 className="text-[15px] font-semibold tracking-tight">Reserve a garden plot</h3>
          <p className="text-[13px] text-muted-foreground">Plots on the east terrace open on the first Saturday of March.</p>
        </div>
        <FloatingLabelInput placement={placement} disabled={disabled} inputRef={nameRef} label="Name on the plot" autoComplete="name" required value={name} onChange={setName} error={nameError} />
        <FloatingLabelInput
          placement={placement}
          disabled={disabled}
          inputRef={emailRef}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={setEmail}
          error={emailError}
          hint="Only for the plot map and the watering rota."
        />
        <FloatingLabelInput placement={placement} disabled={disabled} label="Anything we should know?" placeholder="Raised bed, near the tap, shade" maxLength={80} value={note} onChange={setNote} hint="Optional" />
        <div className="mt-2 flex items-center gap-3">
          <Button type="submit" disabled={disabled}>
            Reserve
          </Button>
          <p role="status" className="min-w-0 text-[12.5px] text-muted-foreground">
            {booked ? `Saved a plot for ${booked}.` : ""}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Placement">
            <SegmentedControl aria-label="Placement" size="sm" options={PLACEMENTS} value={placement} onValueChange={(v) => setPlacement(v as FloatingLabelPlacement)} />
          </PanelRow>
          <PanelRow label="Fields">
            <SegmentedControl aria-label="Fields" size="sm" options={STATES} value={enabled} onValueChange={setEnabled} />
          </PanelRow>
          <PanelRow label="Demo">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setName("");
                setEmail("");
                setNote("");
                setChecked(false);
                setBooked("");
              }}
            >
              Clear
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
