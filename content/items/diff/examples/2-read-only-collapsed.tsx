"use client";

import { ProseDiff } from "@/components/ui/some-uiux/diff/prose-diff";

export const title = "Read only, collapsed";

const BEFORE = `# Release notes

The export feature is not available on the Starter plan right now.

## What's next
We are polishing the table view.
Sorting will come first.
Filters follow a week later.

## Contact
Write to support and we will reply within two days.`;

const AFTER = `# Release notes

Exports are now available on the Starter plan.

## What's next
We are polishing the table view.
Sorting will come first.
Filters follow a week later.

## Contact
Write to support and we will reply within one day.`;

export default function ReadOnlyCollapsed() {
  return (
    <div className="px-[18px] py-4">
      <ProseDiff mode="read" before={BEFORE} after={AFTER} collapseUnchanged contextLines={1} />
    </div>
  );
}
