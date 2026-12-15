"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ChoiceCards, type ChoiceCardOption } from "@/components/ui/some-uiux/choice-cards/choice-cards";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Gliding selection and prices";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const plans: ChoiceCardOption[] = [
  { value: "starter", label: "Starter", description: "1M tokens a month, one workspace", meta: "$18" },
  { value: "growth", label: "Growth", description: "8M tokens, evals and traces for the whole team", meta: "$34" },
  { value: "scale", label: "Scale", description: "40M tokens and priority routing", meta: "$72" },
  { value: "edu", label: "Education", description: "Classroom seats", disabledReason: "Opens again on January 12", meta: "$9", disabled: true },
];

const routing: ChoiceCardOption[] = [
  { value: "shared", label: "Shared pool", description: "Best effort, a few seconds at peak", meta: "Included", icon: glyph("M8 2.5 2.5 5.25 8 8l5.5-2.75zM2.5 8 8 10.75 13.5 8M2.5 10.75 8 13.5l5.5-2.75") },
  { value: "reserved", label: "Reserved capacity", description: "Steady latency for production traffic", meta: "$12 / day", icon: glyph("M3 4.5h10v7H3zM5.5 4.5v-2M10.5 4.5v-2") },
  { value: "dedicated", label: "Dedicated cluster", description: "Your own hardware in the region you pick", meta: "$29 / day", icon: glyph("M8.75 2 4 9h4l-.75 5L12 7H8z") },
  { value: "onprem", label: "On your servers", description: "Run the gateway yourself", disabledReason: "Not available on this plan", meta: "Contact us", icon: glyph("M2.75 3.25h10.5v4H2.75zM2.75 8.75h10.5v4H2.75zM5 5.25h.01M5 10.75h.01"), disabled: true },
];

const RING = [
  { value: "glide", label: "Glides" },
  { value: "static", label: "Static" },
];

export default function GlidingSelectionExample() {
  const [ring, setRing] = useState("glide");
  const [plan, setPlan] = useState("growth");
  const [sent, setSent] = useState("");
  const glide = ring === "glide";
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`plan=${data.get("plan")} · routing=${data.get("routing") ?? "none"}`);
  };
  return (
    <>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-xl gap-6 py-2">
        <ChoiceCards legend="Plan" name="plan" options={plans} value={plan} onValueChange={setPlan} columns={2} metaPosition="footer" glide={glide} />
        <ChoiceCards legend="Routing" name="routing" options={routing} defaultValue="shared" columns={1} glide={glide} />
        <div className="flex min-w-0 items-center gap-3">
          <Button type="submit">Continue</Button>
          <p className="min-w-0 truncate font-mono text-[12px] text-muted-foreground" aria-live="polite">
            {sent}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Ring">
            <SegmentedControl aria-label="Ring" size="sm" value={ring} onValueChange={setRing} options={RING} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
