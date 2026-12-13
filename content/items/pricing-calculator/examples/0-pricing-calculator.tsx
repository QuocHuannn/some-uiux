"use client";

import { PricingCalculator, type CalcPlan } from "@/components/ui/some-uiux/blocks/marketing/pricing-calculator";

export const title = "Pricing Calculator";
export const flush = true;

const SEAT_PLANS: CalcPlan[] = [
  { id: "starter", name: "Starter", description: "For a small team trying agents out.", seatPrice: 12, yearlyDiscount: 0.2, seatCap: 10, features: ["3 agents", "Shared inbox"] },
  { id: "team", name: "Team", description: "For teams that ship with agents every day.", seatPrice: 20, yearlyDiscount: 0.2, seatCap: 50, features: ["Unlimited agents", "Approvals and audit log"] },
  { id: "scale", name: "Scale", description: "For a company rolling agents out widely.", seatPrice: 32, yearlyDiscount: 0.25, features: ["SSO and SCIM", "Priority support"] },
];

export default function PricingCalculatorExample() {
  return <PricingCalculator plans={SEAT_PLANS} seats={{ default: 5 }} onChoose={() => {}} />;
}
