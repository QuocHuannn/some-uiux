"use client";

import { useState } from "react";
import { PaymentFlow } from "@/components/ui/some-uiux/payment-flow/payment-flow";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Payment Flow";

export default function PaymentFlowExample() {
  const [outcome, setOutcome] = useState<"approved" | "declined">("approved");
  const [loop, setLoop] = useState(true);
  return (
    <>
      <PaymentFlow key={outcome} className="mx-auto" outcome={outcome} loop={loop} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "approved" | "declined")}
              options={[
                { value: "approved", label: "Authorised" },
                { value: "declined", label: "Declined" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Repeat">
            <Switch checked={loop} onCheckedChange={setLoop} label="Start over after the last step" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
