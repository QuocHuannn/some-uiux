"use client";

import { Automations, type Automation } from "@/components/ui/some-uiux/automations/automations";

export const title = "Read only, one automation";

const ONE: Automation[] = [
  {
    id: "digest",
    name: "Morning digest to #eng",
    prompt: "Summarise yesterday's merged pull requests, failed deploys and open incidents in five bullets.\nPost to #eng and mention the on-call engineer if an incident is still open.",
    agent: "Release notes",
    enabled: true,
    trigger: { kind: "schedule", summary: "Every weekday at 9:00", timezone: "Lisbon time", next: ["Mon 15 Dec, 9:00", "Tue 16 Dec, 9:00", "Wed 17 Dec, 9:00"] },
    runs: [
      { id: "d6", at: "Today, 9:00", status: "succeeded", duration: "1m 12s", note: "Posted 5 bullets" },
      { id: "d4", at: "Wed, 9:00", status: "failed", duration: "2m 30s", note: "Chat rate limited" },
      { id: "d3", at: "Tue, 9:00", status: "succeeded", duration: "58s" },
    ],
    stats: { runs: 212, successRate: 0.95, averageDuration: "1m 08s" },
  },
];

export default function DetailsExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] py-2">
      <Automations automations={ONE} title="Your automations" />
    </div>
  );
}
