"use client";

import { useState } from "react";
import { FaqSection, type FaqItem } from "@/components/ui/some-uiux/blocks/marketing/faq-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "FAQ Section";
export const flush = true;

type Layout = "stacked" | "split" | "columns";

const ITEMS: FaqItem[] = [
  { id: "free-plan", category: "Plans", question: "Is there a free plan?", answer: "Yes. The Free plan covers three seats and 500 runs a month, with every core component. Upgrade when you need more runs or the Pro blocks." },
  { id: "refunds", category: "Plans", question: "Can I get a refund?", answer: "Within 14 days of purchase, for any reason. Write to us from the email on the receipt and we'll refund the full amount." },
  { id: "seats", category: "Plans", question: "How do seats work?", answer: "A seat is one person who can sign in. Agents don't use seats. You can move a seat to someone else at any time." },
  { id: "models", category: "Product", question: "Which models can I use?", answer: "Any provider with an API key: bring your own keys, or use ours and pay per run. Switch per agent, not per workspace." },
  { id: "self-host", category: "Product", question: "Can I self-host?", answer: "The components are plain source you copy into your app, so they run wherever your app runs. The hosted dashboard is optional." },
  { id: "data", category: "Security", question: "Where is my data stored?", answer: "In the EU by default, encrypted at rest. Run logs are kept for 30 days unless you change it in settings." },
  { id: "sso", category: "Security", question: "Do you support SSO?", answer: "SAML and OIDC on the Team plan, with SCIM provisioning for user lists." },
];

export default function FaqSectionExample() {
  const [layout, setLayout] = useState<Layout>("stacked");
  return (
    <>
      <FaqSection
        layout={layout}
        items={ITEMS}
        idPrefix="faq-"
        lead="Plans, models and where your data lives."
        contact={{ text: "Can't find the answer? We reply within one business day.", action: { label: "Contact us", href: "#/contact-section" } }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as Layout)}
              options={[
                { value: "stacked", label: "Stacked" },
                { value: "split", label: "Split" },
                { value: "columns", label: "Columns" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
