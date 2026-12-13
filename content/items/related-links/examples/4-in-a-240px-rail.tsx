"use client";

import { RelatedLinks, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { doc, issue } from "./_data";

export const title = "In a 240px rail";
export const flush = true;

const GROUPS: RelatedLinksGroup[] = [
  { id: "blocked", label: "Blocked by a dependency in another workspace", tone: "attention", items: [issue("PLATFORM-STORAGE-40912", "Move the report workers onto the new queue and drain the old one first", "in-progress")] },
  { id: "related", label: "Related", items: [issue("APP-231", "PDF export keeps the page orientation, margins and the hidden columns", "done"), doc("guide", "Reports troubleshooting guide: limits, retries, splitting and the nightly job")] },
];

export default function NarrowRailExample() {
  return (
    <div className="px-4 py-8 sm:px-6">
      <div className="w-[240px] max-w-full rounded-2xl border bg-card p-4">
        <RelatedLinks groups={GROUPS} readOnly onOpen={(_, __, e) => e.preventDefault()} footer="1 ref not found yet: PLATFORM-STORAGE-41207." />
      </div>
    </div>
  );
}
