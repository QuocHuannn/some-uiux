"use client";

import { useState } from "react";
import { PricingCalculator, type CalcMetric, type CalcPlan, type CalcResult, type CalcState } from "@/components/ui/some-uiux/blocks/marketing/pricing-calculator";

export const title = "Controlled";
export const flush = true;

const plans: CalcPlan[] = [
  { id: "starter", name: "Starter", description: "For a small team trying agents out.", seatPrice: 12, yearlyDiscount: 0.2, seatCap: 10, included: 5000, overageRate: 4, features: ["3 agents"] },
  { id: "team", name: "Team", description: "For teams that ship with agents every day.", seatPrice: 20, yearlyDiscount: 0.2, seatCap: 50, included: 50000, overageRate: 2.5, features: ["Unlimited agents"] },
  { id: "scale", name: "Scale", description: "For a company rolling agents out widely.", seatPrice: 32, yearlyDiscount: 0.25, included: 200000, overageRate: 1.5, features: ["SSO and SCIM"] },
];
const metric: CalcMetric = { label: "Agent runs per month", unit: "runs", min: 1000, max: 1000000, step: 1000, scale: "log", per: 1000 };

export default function PricingCalculatorControlledExample() {
  const [value, setValue] = useState<CalcState>({ seats: 12, usage: 60000, billing: "yearly" });
  const [chosen, setChosen] = useState<CalcResult | null>(null);
  const chip = "h-[26px] rounded-[7px] border px-2.5 text-[12px] text-foreground hover:bg-muted [border-color:color-mix(in_srgb,var(--foreground)_10%,transparent)]";
  return (
    <div className="flex flex-col gap-[17px]">
      <div className="flex flex-wrap items-center gap-2">
        {[5, 12, 40].map((n) => (
          <button key={n} type="button" className={chip} onClick={() => setValue((v) => ({ ...v, seats: n }))}>
            {n} seats
          </button>
        ))}
        <span className="text-[12px] text-muted-foreground tabular-nums">
          Now: {value.seats} seats, {value.usage.toLocaleString("en-US")} runs, {value.billing}
        </span>
      </div>
      <PricingCalculator mode="usage" description="Seats plus agent runs. Drag to see the plan that fits." plans={plans} metric={metric} value={value} onChange={(r) => setValue({ seats: r.seats, usage: r.usage, billing: r.billing })} onChoose={(_, r) => setChosen(r)} />
      <p className="text-[13px] text-muted-foreground">
        {chosen ? `Chose ${chosen.planId} for ${chosen.seats} seats: ${chosen.total === null ? "talk to sales" : `$${chosen.total} billed ${chosen.billing}`}.` : "Nothing chosen yet."}
      </p>
    </div>
  );
}
