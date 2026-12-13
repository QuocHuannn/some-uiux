"use client";

import { CTASection } from "@/components/ui/some-uiux/blocks/marketing/cta-section";

export const title = "Email capture";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CTASectionCaptureExample() {
  return (
    <CTASection
      layout="split"
      title="Month-end notes, once a month"
      lead="What changed in Northwind, and one tip for closing the books faster."
      capture={{
        placeholder: "you@company.com",
        button: "Subscribe",
        note: "One email a month. Try a@example.com to see an error.",
        thanks: "You're on the list. Check your inbox.",
        onSubmit: async (email) => {
          await sleep(700);
          if (email === "a@example.com") throw new Error("That address is already subscribed.");
        },
      }}
    />
  );
}
