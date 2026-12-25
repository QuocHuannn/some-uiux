"use client";

import { useState } from "react";
import { UsageBilling, SAMPLE_METERS, SAMPLE_NEXT_PLAN } from "@/components/ui/some-uiux/usage-billing/usage-billing";
import { SAMPLE_CARD, SAMPLE_INVOICES, SAMPLE_PLAN } from "@/components/ui/some-uiux/usage-billing/usage-billing-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function UsageBillingEdgeCases() {
  const [kind, setKind] = useState("early");
  return (
    <>
      {kind === "early" && (
        <UsageBilling
          key="early"
          className="mx-auto max-w-[920px]"
          cycle={{ month: "May", days: 31, today: 2 }}
          dailySpend={[64, 71]}
          budget={4500}
          card={SAMPLE_CARD}
          plan={SAMPLE_NEXT_PLAN}
          nextPlan={null}
          rules={[]}
          invoices={[]}
          meters={SAMPLE_METERS.map((m) => ({ ...m, used: Math.round(m.used / 12) }))}
        />
      )}
      {kind === "over" && (
        <UsageBilling
          key="over"
          className="mx-auto max-w-[920px]"
          title="A billing page title long enough to show how the header wraps on a narrow screen"
          cycle={{ month: "September", days: 30, today: 28 }}
          dailySpend={[160, 171, 182, 190, 175, 168, 201, 210, 199, 205, 220, 231, 225, 240, 238, 251, 260, 255, 262, 270, 281, 279, 290, 301, 296, 310, 322, 330]}
          budget={5200}
          meters={SAMPLE_METERS}
          plan={SAMPLE_PLAN}
          nextPlan={SAMPLE_NEXT_PLAN}
          invoices={SAMPLE_INVOICES}
          card={SAMPLE_CARD}
          rules={[
            { id: "a", amount: 1000, email: true, chat: false },
            { id: "b", amount: 2000, email: false, chat: true },
            { id: "c", amount: 3000, email: true, chat: true },
            { id: "d", amount: 4000, email: true, chat: false },
            { id: "e", amount: 5000, email: true, chat: true },
          ]}
        />
      )}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "early", label: "Day 2, top plan, nothing yet" },
                { value: "over", label: "Past budget, five alerts" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
