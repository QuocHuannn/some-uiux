"use client";

import { IssueChip, ISSUE_STATUSES, type IssueChipIssue } from "@/components/ui/some-uiux/issue-chip";

export const title = "Every status";
export const flush = true;

const TITLES = ["Saved filters for reports", "Invite copy for guests", "Search result order", "Receipt emails", "SAML sign-in callback", "Charts in dark mode", "Old CSV import"];

const ISSUES: IssueChipIssue[] = ISSUE_STATUSES.map((status, i) => ({ id: `APP-${31 + i}`, title: TITLES[i], status }));

export default function EveryStatusExample() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-10">
      {ISSUES.map((issue) => (
        <IssueChip key={issue.id} issue={issue} onOpen={() => {}} />
      ))}
    </div>
  );
}
