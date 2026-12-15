"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExpandableCard } from "@/components/ui/some-uiux/expandable-card/expandable-card";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Expandable Card";

const PLANS = {
  yearly: { summary: "Billed yearly, $2,400 a year, renews March 4", seats: "10 seats at $20 a month each, extra seats $20" },
  monthly: { summary: "Billed monthly, $240 a month, renews March 4", seats: "10 seats at $24 a month each, extra seats $24" },
};

export default function ExpandableCardExample() {
  const [billing, setBilling] = useState<"yearly" | "monthly">("yearly");
  const [grow, setGrow] = useState("wider");
  const plan = PLANS[billing];
  return (
    <>
      <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6">
        <ExpandableCard title="Team plan" description={plan.summary} width={400} expandedWidth={grow === "wider" ? 560 : undefined}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5">
            <dt>Seats</dt>
            <dd className="text-foreground">{plan.seats}</dd>
            <dt>Agent runs</dt>
            <dd className="text-foreground">20,000 a month, then $4 per 1,000</dd>
            <dt>Retention</dt>
            <dd className="text-foreground">Run history kept for 180 days</dd>
            <dt>Support</dt>
            <dd className="text-foreground">Shared channel, replies within one business day</dd>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="h-8 rounded-[9px] bg-primary px-3.5 text-[13px] font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
              Change plan
            </button>
            <button type="button" className="h-8 rounded-[9px] px-3.5 text-[13px] font-medium text-foreground outline-none hover:bg-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring">
              Download invoices
            </button>
          </div>
        </ExpandableCard>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Billing">
            <SegmentedControl
              aria-label="Billing"
              size="sm"
              value={billing}
              onValueChange={(v) => setBilling(v as "yearly" | "monthly")}
              options={[
                { value: "yearly", label: "Yearly" },
                { value: "monthly", label: "Monthly" },
              ]}
            />
          </PanelRow>
          <PanelRow label="When open">
            <SegmentedControl
              aria-label="When open"
              size="sm"
              value={grow}
              onValueChange={setGrow}
              options={[
                { value: "wider", label: "Grow wider" },
                { value: "same", label: "Same width" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
