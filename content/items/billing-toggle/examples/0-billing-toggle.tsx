"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { BillingPrice, BillingToggle, type BillingToggleOption } from "@/components/ui/some-uiux/billing-toggle/billing-toggle";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Billing Toggle";

const PLANS = [
  // Monthly prices whose yearly price is exactly 20% less, so every pair matches the badge.
  { name: "Solo", note: "One person, every model", monthly: 15 },
  { name: "Team", note: "Shared agents for up to 20 people", monthly: 25 },
  { name: "Business", note: "SSO, audit log and admin roles", monthly: 50 },
];
const YEARLY_OFF = 0.2;

const BADGES = [
  { value: "swap", label: "Rewrites" },
  { value: "static", label: "Static" },
];
const SIZES = [
  { value: "md", label: "Medium" },
  { value: "sm", label: "Small" },
];

export default function BillingToggleExample() {
  const [period, setPeriod] = useState("yearly");
  const [badge, setBadge] = useState("swap");
  const [size, setSize] = useState<"sm" | "md">("md");
  const options: BillingToggleOption[] = [
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: badge === "swap" ? "Saving 20%" : undefined },
  ];
  const yearly = period === "yearly";
  return (
    <>
      <div className="mx-auto w-full max-w-md py-4">
        <div className="rounded-2xl border bg-card px-4 pt-3 pb-1 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <h3 className="text-[15px] font-semibold tracking-tight">Plans</h3>
            <BillingToggle value={period} onValueChange={setPeriod} options={options} size={size} />
          </div>
          <ul className="divide-y border-t">
            {PLANS.map((p) => {
              const perMonth = yearly ? Math.round(p.monthly * (1 - YEARLY_OFF)) : p.monthly;
              return (
                <li key={p.name} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium">{p.name}</div>
                    <div className="text-[12.5px] text-muted-foreground">{p.note}</div>
                  </div>
                  <div className="flex flex-none flex-col items-end gap-0.5">
                    <BillingPrice amount={perMonth} was={yearly ? p.monthly : undefined} period="/ mo" />
                    <span className="text-[12px] text-muted-foreground tabular-nums">{yearly ? `$${perMonth * 12} billed yearly` : "Billed monthly"}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Badge">
            <SegmentedControl aria-label="Badge" size="sm" value={badge} onValueChange={setBadge} options={BADGES} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md")} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
