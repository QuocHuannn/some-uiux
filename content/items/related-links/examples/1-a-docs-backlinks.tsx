"use client";

import { RelatedLinks, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { DecisionIcon, doc, issue } from "./_data";

export const title = "A doc's backlinks";
export const flush = true;

const GROUPS: RelatedLinksGroup[] = [
  { id: "mentioned", label: "Mentioned in", items: [doc("d1", "First-week checklist for new team owners"), doc("d2", "Spring plan: report sharing"), doc("d3", "Support replies: PDF exports")] },
  { id: "issues", label: "Linked from issues", items: [issue("APP-238", "Download a saved report as PDF", "in-progress"), issue("API-70", "Report links expire after seven days", "todo")] },
  { id: "decisions", label: "Decisions", items: [{ id: "dec1", title: "Reports are built in the background", href: "#dec1", kind: <DecisionIcon />, kindLabel: "Decision" }] },
];

export default function DocBacklinksExample() {
  return (
    <div className="px-4 py-8 sm:px-6">
      <div className="w-full max-w-[290px] rounded-2xl border bg-card p-4">
        <RelatedLinks heading="Backlinks" groups={GROUPS} readOnly onOpen={(_, __, e) => e.preventDefault()} footer="2 refs not found yet: APP-12 and a deleted doc." />
      </div>
    </div>
  );
}
