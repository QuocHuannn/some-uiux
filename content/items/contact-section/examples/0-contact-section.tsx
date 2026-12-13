"use client";

import { useState } from "react";
import { ContactSection, MethodIcons, type ContactMethod } from "@/components/ui/some-uiux/blocks/marketing/contact-section";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Contact Section";
export const flush = true;

type Layout = "split" | "cards" | "simple";

const METHODS: ContactMethod[] = [
  { label: "Email", value: "hello@northwind.example", href: "mailto:hello@northwind.example", icon: MethodIcons.email, note: "Replies within one business day" },
  { label: "Chat", value: "Community forum", href: "#/contact-section", icon: MethodIcons.chat, note: "Answers from the team and other builders" },
  { label: "Office", value: "Torstraße 140, Berlin", icon: MethodIcons.office, note: "Mon to Fri, 9:00 to 17:00 CET" },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ContactSectionExample() {
  const [layout, setLayout] = useState<Layout>("split");
  return (
    <>
      <ContactSection
        layout={layout}
        title="Talk to us"
        lead="Questions about plans, a bug you can't shake, or an idea for a component. A person reads every message."
        methods={METHODS}
        onSubmit={async () => {
          await sleep(900);
        }}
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
                { value: "split", label: "Split" },
                { value: "cards", label: "Cards" },
                { value: "simple", label: "Simple" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
