"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PlanComparison, type PlanComparisonGroup, type PlanComparisonPeriod, type PlanComparisonPlan } from "@/components/ui/some-uiux/blocks/marketing/plan-comparison";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Upgrade from the current plan";

const PERIODS: PlanComparisonPeriod[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "2 months free" },
];

const PRICES: Record<string, Record<string, number>> = {
  starter: { monthly: 0, yearly: 0 },
  pro: { monthly: 30, yearly: 25 },
  scale: { monthly: 90, yearly: 75 },
};

const plans = (billing: boolean): PlanComparisonPlan[] => [
  { id: "starter", name: "Starter", tagline: "Where your workspace is today", price: 0, unit: "forever" },
  { id: "pro", name: "Pro", tagline: "More runs and longer memory", price: billing ? PRICES.pro : PRICES.pro!.monthly, unit: "per workspace / month", selectLabel: "Choose Pro" },
  { id: "scale", name: "Scale", tagline: "For agents that run all day", price: billing ? PRICES.scale : PRICES.scale!.monthly, unit: "per workspace / month", selectLabel: "Choose Scale" },
];

const groups = (folded: boolean): PlanComparisonGroup[] => [
  {
    id: "limits",
    title: "Limits",
    rows: [
      { id: "runs", label: "Runs a day", values: { starter: "50", pro: "1,000", scale: "10,000" } },
      { id: "memory", label: "Agent memory", values: { starter: "7 days", pro: "90 days", scale: "Unlimited" } },
      { id: "schedules", label: "Scheduled agents", values: { starter: "1", pro: "20", scale: "Unlimited" } },
    ],
  },
  {
    id: "tools",
    title: "Tools",
    defaultOpen: !folded,
    rows: [
      { id: "browse", label: "Web browsing", values: { starter: true, pro: true, scale: true } },
      { id: "code", label: "Run code", values: { starter: { value: "partial", note: "30 seconds per run" }, pro: true, scale: true } },
      { id: "email", label: "Send email for you", values: { starter: false, pro: true, scale: true } },
    ],
  },
  {
    id: "team",
    title: "Team",
    defaultOpen: !folded,
    rows: [
      { id: "seats", label: "Members", values: { starter: "1", pro: "5", scale: "25" } },
      { id: "approvals", label: "Approvals before an agent acts", values: { starter: false, pro: false, scale: true } },
    ],
  },
];

const GROUP_OPTIONS = [
  { value: "folded", label: "Folded" },
  { value: "open", label: "Open" },
];
const BILLING_OPTIONS = [
  { value: "switch", label: "Switch" },
  { value: "fixed", label: "Fixed" },
];

export default function UpgradeExample() {
  const [fold, setFold] = useState("folded");
  const [billing, setBilling] = useState("switch");
  const [period, setPeriod] = useState("monthly");
  const [selected, setSelected] = useState<string | null>(null);
  const withBilling = billing === "switch";
  const list = plans(withBilling);
  const chosen = list.find((p) => p.id === selected);
  const price = chosen ? PRICES[chosen.id]![withBilling ? period : "monthly"] : undefined;
  return (
    <>
      <div className="flex flex-col gap-3">
        <PlanComparison
          key={`${fold}-${billing}`}
          title="Upgrade your workspace"
          description="You are on Starter. Pick a plan to see what it adds; nothing changes until you confirm."
          plans={list}
          groups={groups(fold === "folded")}
          periods={withBilling ? PERIODS : undefined}
          period={period}
          onPeriodChange={setPeriod}
          selected={selected}
          onSelectedChange={setSelected}
          currentPlan="starter"
          differencesToggle={false}
          legend={false}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
          <p className="text-[13px] text-muted-foreground">
            {chosen ? (
              <>
                <span className="font-medium text-foreground">{chosen.name}</span> at ${price} per workspace a month{withBilling && period === "yearly" ? ", billed yearly" : ""}.
              </>
            ) : (
              "No plan chosen yet."
            )}
          </p>
          <Button size="sm" disabled={!chosen}>
            Confirm upgrade
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Groups">
            <SegmentedControl aria-label="Groups" size="sm" value={fold} onValueChange={setFold} options={GROUP_OPTIONS} />
          </PanelRow>
          <PanelRow label="Billing">
            <SegmentedControl aria-label="Billing" size="sm" value={billing} onValueChange={setBilling} options={BILLING_OPTIONS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
