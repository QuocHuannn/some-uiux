"use client";

import { RelatedLinks, type RelatedLinksGroup } from "@/components/ui/some-uiux/related-links";
import { issue } from "./_data";

export const title = "A long list";
export const flush = true;

const GROUPS: RelatedLinksGroup[] = [
  {
    id: "related",
    label: "Related",
    items: [
      issue("APP-231", "PDF export keeps the page orientation", "done"),
      issue("APP-244", "Progress bar while a report builds", "in-review"),
      issue("APP-247", "Empty state for the reports list", "backlog"),
      issue("APP-251", "Remember the last chosen paper size", "todo"),
      issue("APP-255", "Export action in the bulk toolbar", "in-progress"),
      issue("APP-258", "Page numbers in the footer", "todo"),
      issue("APP-262", "Fonts embedded for offline viewing", "backlog"),
      issue("APP-266", "Landscape tables wrap on narrow pages", "in-review"),
      issue("APP-270", "Cover page with the report name", "todo"),
      issue("APP-273", "Retry button on a failed build", "blocked"),
      issue("APP-277", "Accessible tags in exported PDFs", "backlog"),
      issue("APP-281", "Old print view removed", "canceled"),
    ],
  },
];

export default function LongListExample() {
  return (
    <div className="px-4 py-8 sm:px-6">
      <div className="w-full max-w-[290px] rounded-2xl border bg-card p-4">
        <RelatedLinks groups={GROUPS} readOnly onOpen={(_, __, e) => e.preventDefault()} />
      </div>
    </div>
  );
}
