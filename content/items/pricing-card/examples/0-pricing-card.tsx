"use client";

import { useState } from "react";
import { PricingCard, type CardLayout, type CardPattern, type CardTone } from "@/components/ui/some-uiux/blocks/marketing/pricing-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Pricing Card";

export default function PricingCardExample() {
  const [pattern, setPattern] = useState<CardPattern>("zigzag");
  const [layout, setLayout] = useState<CardLayout>("plain");
  const [tone, setTone] = useState<CardTone>("plain");
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <PricingCard
          badge="Most teams pick this"
          name="Team"
          description="For teams that ship agent features every week."
          billing={{
            options: [
              { value: "monthly", label: "Monthly" },
              { value: "yearly", label: "Yearly", badge: "-20%" },
            ],
          }}
          price={{
            monthly: { amount: "$24", per: "per seat / month" },
            yearly: { amount: "$19", per: "per seat / month", note: "Billed yearly" },
          }}
          cta={{ label: "Start a 14-day trial", onClick: () => {} }}
          features={["Unlimited projects and agents", "Run history kept for 90 days", "SSO and audit log", "Priority support, one business day"]}
          footnote="No card needed for the trial."
          pattern={pattern}
          layout={layout}
          tone={tone}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pattern">
            <SegmentedControl
              aria-label="Pattern"
              size="sm"
              value={pattern}
              onValueChange={(v) => setPattern(v as CardPattern)}
              options={[
                { value: "zigzag", label: "Zigzag" },
                { value: "stripes", label: "Stripes" },
                { value: "grid", label: "Grid" },
                { value: "dots", label: "Dots" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as CardLayout)}
              options={[
                { value: "plain", label: "Plain" },
                { value: "full", label: "Full" },
                { value: "band", label: "Band" },
                { value: "frame", label: "Frame" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as CardTone)}
              options={[
                { value: "plain", label: "Plain" },
                { value: "accent", label: "Accent" },
                { value: "inverted", label: "Inverted" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
