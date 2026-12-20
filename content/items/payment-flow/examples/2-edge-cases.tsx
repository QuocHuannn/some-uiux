"use client";

import { useState } from "react";
import { PaymentFlow } from "@/components/ui/some-uiux/payment-flow/payment-flow";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("held");
  return (
    <>
      {kind === "held" && <PaymentFlow className="mx-auto" paused autoPlay={false} />}
      {kind === "long" && (
        <PaymentFlow
          className="mx-auto"
          title="Marketplace order with a long heading that wraps"
          amount={8640}
          fee={259}
          balance={1250000}
          currency="JPY"
          locale="ja-JP"
          outcome="declined"
          declineReason="the card is reported lost"
          nodes={{ gateway: { label: "Payment orchestration layer", meta: "Routes between acquirers" }, issuer: { label: "Issuing bank of the cardholder" } }}
        />
      )}
      {kind === "bare" && <PaymentFlow className="mx-auto" controls={false} speed={2} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "held", label: "Held, no autoplay" },
                { value: "long", label: "Long labels" },
                { value: "bare", label: "No controls, 2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
