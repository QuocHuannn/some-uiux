"use client";

import { HeroCentered } from "@/components/ui/some-uiux/blocks/marketing/hero";

export const title = "Left-aligned with facts";
export const flush = true;

export default function HeroFactsExample() {
  return (
    <HeroCentered
      as="h2"
      align="start"
      eyebrow={{ badge: "New", label: "Multi-entity reporting", href: "#/changelog" }}
      title="Close the month in two days, not ten"
      lead="Receipts arrive by email, chat or the app. Northwind matches them, codes them to the right account and hands your accountant a clean export."
      primary={{ label: "Start a 14-day trial", href: "#/sign-up" }}
      secondary={{ label: "Talk to sales", href: "#/sales" }}
      facts={[
        { value: "30+ banks", label: "Card feeds" },
        { value: "Ledgerly, Bookwise", label: "Ledger exports" },
        { value: "EU or US", label: "Data residency" },
        { value: "Under 2 hours", label: "Support reply" },
      ]}
    />
  );
}
