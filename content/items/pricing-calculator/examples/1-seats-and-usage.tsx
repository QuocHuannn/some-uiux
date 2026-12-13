"use client";

import { PricingCalculator, type CalcMetric, type CalcPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-calculator";

export const title = "Seats and usage";
export const flush = true;

const plans: CalcPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For a small team trying agents out.",
    seatPrice: 12,
    yearlyDiscount: 0.2,
    seatCap: 10,
    included: 5000,
    overageRate: 4,
    features: ["3 agents"],
  },
  { id: "team", name: "Team", description: "For teams that ship with agents every day.", seatPrice: 20, yearlyDiscount: 0.2, seatCap: 50, included: 50000, overageRate: 2.5, features: ["Unlimited agents"] },
  { id: "scale", name: "Scale", description: "For a company rolling agents out widely.", seatPrice: 32, yearlyDiscount: 0.25, included: 200000, overageRate: 1.5, features: ["SSO and SCIM"] },
];

const metric: CalcMetric = { label: "Agent runs per month", unit: "runs", min: 1000, max: 1000000, step: 1000, scale: "log", per: 1000, default: 20000 };

export default function PricingCalculatorUsageExample() {
  return (
    <PricingCalculator
      mode="usage"
      plans={plans}
      metric={metric}
      seats={{ default: 8 }}
      description="Seats plus agent runs. Drag to see the plan that fits."
      onChoose={() => {}}
    />
  );
}
