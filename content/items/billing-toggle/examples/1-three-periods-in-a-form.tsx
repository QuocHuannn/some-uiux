"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BillingPrice, BillingToggle, type BillingToggleOption } from "@/components/ui/some-uiux/billing-toggle/billing-toggle";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Three periods in a form";

const PERIODS: BillingToggleOption[] = [
  { value: "month", label: "Monthly" },
  { value: "quarter", label: "Quarterly", badge: "−8%" },
  { value: "year", label: "Yearly", badge: "−25%" },
];
const PRICE: Record<string, { each: number; label: string; total: number }> = {
  month: { each: 1490, label: "/ month", total: 1490 },
  quarter: { each: 1371, label: "/ month, billed quarterly", total: 4113 },
  year: { each: 1118, label: "/ month, billed yearly", total: 13416 },
};

const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function ThreePeriodsExample() {
  const [period, setPeriod] = useState("year");
  const [state, setState] = useState("default");
  const [sent, setSent] = useState("");
  const p = PRICE[period] ?? PRICE.month!;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(`period=${new FormData(e.currentTarget).get("period")}`);
  };
  return (
    <>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-md justify-items-start gap-4 p-5">
        <div className="grid gap-1">
          <span className="text-[13px] font-medium">Inference credits, 10M tokens</span>
          <span className="text-[12.5px] text-muted-foreground">Prices in Swiss francs, grouped the Swiss way.</span>
        </div>
        <BillingToggle name="period" label="Billing period" options={PERIODS} defaultValue="year" onValueChange={setPeriod} disabled={state === "disabled"} />
        <BillingPrice amount={p.each} currency="CHF" locale="de-CH" was={period === "month" ? undefined : 1490} period={p.label} size="lg" />
        <p className="text-[12px] text-muted-foreground tabular-nums">{`CHF ${p.total.toLocaleString("de-CH")} per ${period === "month" ? "month" : period === "quarter" ? "quarter" : "year"}`}</p>
        <div className="flex min-w-0 items-center gap-3">
          <Button type="submit" disabled={state === "disabled"}>
            Continue
          </Button>
          <p className="font-mono text-[12px] text-muted-foreground" aria-live="polite">
            {sent}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
