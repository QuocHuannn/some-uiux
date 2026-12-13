"use client";

import { Marquee } from "@/components/ui/some-uiux/marquee/marquee";

export const title = "Two rows, opposite ways";

const TOP = ["Billing", "Onboarding", "Search", "Approvals", "Exports", "Roles", "Audit log", "Imports", "Themes", "Webhooks"];
const BOTTOM = ["Imports", "Themes", "Webhooks", "Audit log", "Roles", "Exports", "Approvals", "Billing", "Onboarding", "Search"];

export default function TwoRowsExample() {
  const chip = (label: string) => (
    <span key={label} className="inline-flex h-9 items-center rounded-full bg-muted px-4 text-[13px] font-medium whitespace-nowrap text-foreground">
      {label}
    </span>
  );
  return (
    <div className="flex flex-col gap-3 px-4 py-8">
      <Marquee gap={12} controls="start" controlsLabel="features" label="Features">
        {TOP.map(chip)}
      </Marquee>
      <Marquee gap={12} reverse controls={false} label="More features">
        {BOTTOM.map(chip)}
      </Marquee>
    </div>
  );
}
