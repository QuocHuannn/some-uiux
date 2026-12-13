import { IssueStatusGlyph, ISSUE_STATUS_LABEL, type IssueStatus } from "@/components/ui/some-uiux/issue-chip";
import type { RelatedLinkItem } from "@/components/ui/some-uiux/related-links";

/** Shared demo rows for the Related Links examples. */

export const DocIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M4 1.75h5.25L12.25 4.75v9.5H4z" />
    <path d="M9 1.75V5h3.25M6 8h4M6 10.5h4" strokeLinecap="round" />
  </svg>
);

export const DecisionIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M8 14V8M8 8 4 4M8 8l4-4M2.5 4.5V2.5h2M13.5 4.5V2.5h-2" />
  </svg>
);

export function issue(key: string, title: string, status: IssueStatus): RelatedLinkItem {
  return { id: key, key, title, href: `#${key}`, status: <IssueStatusGlyph status={status} />, statusLabel: ISSUE_STATUS_LABEL[status], done: status === "done" };
}

export function doc(id: string, title: string, extra?: Partial<RelatedLinkItem>): RelatedLinkItem {
  return { id, title, href: `#${id}`, kind: <DocIcon />, kindLabel: "Doc", ...extra };
}
