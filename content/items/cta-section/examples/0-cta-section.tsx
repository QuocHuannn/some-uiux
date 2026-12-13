"use client";

import { useState } from "react";
import { CTASection } from "@/components/ui/some-uiux/blocks/marketing/cta-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "CTA Section";
export const flush = true;

type Tone = "plain" | "accent" | "inverted";

export default function CTASectionExample() {
  const [tone, setTone] = useState<Tone>("plain");
  return (
    <>
      <CTASection
        tone={tone}
        title="Try Northwind on last month's expenses"
        lead="Connect a card feed and see matched receipts in about ten minutes. No credit card needed."
        primary={{ label: "Start a 14-day trial", href: "#/sign-up" }}
        secondary={{ label: "Talk to sales", href: "#/sales" }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as Tone)}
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
