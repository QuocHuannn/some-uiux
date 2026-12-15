"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MoneyInput, type MoneyInputDetails } from "@/components/ui/some-uiux/money-input/money-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Money Input";

const STATES = [
  { value: "default", label: "Default" },
  { value: "readonly", label: "Read only" },
  { value: "disabled", label: "Disabled" },
];

export default function MoneyInputExample() {
  const [state, setState] = useState("default");
  const [amount, setAmount] = useState<number | null>(25000);
  const [details, setDetails] = useState<MoneyInputDetails | null>(null);
  return (
    <>
      <div className="mx-auto grid w-full max-w-sm gap-4 p-5">
        <MoneyInput
          label="Monthly budget"
          value={amount}
          onValueChange={(v, d) => {
            setAmount(v);
            setDetails(d);
          }}
          min={1000}
          max={500000}
          description="Agents pause once the month's spend reaches this amount."
          readOnly={state === "readonly"}
          disabled={state === "disabled"}
        />
        <p className="text-[12px] text-muted-foreground">
          Stored as <code className="font-mono tabular-nums">{String(amount)}</code> minor units{details?.formatted ? ` (${details.formatted} ${details.currency})` : ""}.
        </p>
      </div>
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
