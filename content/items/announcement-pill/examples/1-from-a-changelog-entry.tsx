"use client";

import { AnnouncementPill, fromChangelogEntry } from "@/components/ui/some-uiux/blocks/site/announcement-pill";
import type { ChangelogEntry } from "@/components/ui/some-uiux/blocks/content/changelog-feed";

export const title = "From a changelog entry";
export const flush = true;

const ENTRY: ChangelogEntry = {
  id: "2-7",
  version: "2.7",
  date: "2026-11-18",
  title: "Budgets per agent",
  tags: ["new"],
  summary: "Set a monthly spend cap for each agent. At 80% the owner gets a note; at 100% the agent pauses until someone raises the cap.",
  media: { alt: "A budget meter at 80 percent", hue: 152 },
  links: [{ label: "See what changed in 2.7", href: "#changelog-2-7" }],
};

export default function AnnouncementPillEntryExample() {
  return (
    <div className="flex min-h-[460px] justify-center px-4 py-8">
      <AnnouncementPill label="2.7" text="Budgets per agent" card={fromChangelogEntry(ENTRY)} />
    </div>
  );
}
