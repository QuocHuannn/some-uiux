"use client";

import { PricingCard } from "@/components/ui/some-uiux/blocks/marketing/pricing-card";

export const title = "Opt in to a pattern";

export default function PricingCardPatternExample() {
  return (
    <div className="flex justify-center px-4 py-10">
      <PricingCard
        name="Lifetime"
        description="Pay once, keep every update."
        price={{ amount: "$89", was: "$149", per: "once" }}
        cta={{ label: "Buy once", onClick: () => {} }}
        features={["Every component and block", "All future updates", "Use in unlimited projects"]}
        pattern="stripes"
        layout="full"
        motion="always"
      />
    </div>
  );
}
