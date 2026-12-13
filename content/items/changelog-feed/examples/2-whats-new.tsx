"use client";

import { ChangelogCompact } from "@/components/ui/some-uiux/blocks/content/changelog-feed";
import { ENTRIES } from "../data";

export const title = "What's new";
export const flush = true;

export default function ChangelogCompactExample() {
  return (
    <div className="grid place-items-center px-4 py-12">
      <div className="w-[320px] rounded-2xl border bg-card p-3 shadow-[0_12px_32px_rgb(0_0_0/0.10)]">
        <ChangelogCompact entries={ENTRIES} seenId="handoff-reload" allHref="#all" onSelect={() => {}} />
      </div>
    </div>
  );
}
