"use client";

import { RelatedLinks, moveResolved, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { doc, issue } from "./_data";

export const title = "When a blocker is done";
export const flush = true;

const RAW: RelatedLinksGroup[] = [
  { id: "blocked-by", label: "Blocked by", tone: "attention", items: [issue("DATA-23", "Nightly job retries partial uploads", "in-progress"), issue("API-64", "Signed URLs for large report files", "done")] },
  { id: "blocks", label: "Blocks", items: [issue("APP-260", "Monthly report email for team owners", "todo")] },
  { id: "related", label: "Related", items: [issue("APP-231", "PDF export keeps the page orientation", "done"), issue("APP-244", "Progress bar while a report builds", "in-review"), doc("reports-guide", "Reports troubleshooting guide", { kindLabel: "Doc, mentions this issue" })] },
];

// Done blockers move to the top of Related before the groups reach the component.
const GROUPS = moveResolved(RAW, { from: "blocked-by", to: "related", isResolved: (i) => Boolean(i.done) });

export default function BlockerDoneExample() {
  return (
    <div className="px-4 py-8 sm:px-6">
      <div className="w-full max-w-[290px] rounded-2xl border bg-card p-4">
        <RelatedLinks groups={GROUPS} readOnly onOpen={(_, __, e) => e.preventDefault()} />
      </div>
    </div>
  );
}
