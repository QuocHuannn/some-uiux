"use client";

import { useState } from "react";
import { Newsletter } from "@/components/ui/some-uiux/blocks/marketing/newsletter";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Newsletter";
export const flush = true;

type Variant = "inline" | "centered" | "card";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function NewsletterExample() {
  const [variant, setVariant] = useState<Variant>("inline");
  const subscribe = async (email: string) => {
    await sleep(800);
    if (email.toLowerCase() === "a@example.com") return "That address is already subscribed.";
  };
  return (
    <>
      <div className={variant === "card" ? "px-4 py-10" : undefined}>
        <Newsletter
          key={variant}
          variant={variant}
          meta="Every other Tuesday"
          note="No spam. Unsubscribe in one click. Try a@example.com to see an error."
          onSubscribe={subscribe}
          className={variant === "inline" ? "border-y-0" : undefined}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl aria-label="Variant" size="sm" value={variant} onValueChange={(v) => setVariant(v as Variant)} options={[{ value: "inline", label: "Inline" }, { value: "centered", label: "Centered" }, { value: "card", label: "Card" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
