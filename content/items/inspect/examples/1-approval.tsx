"use client";

import { InspectApproval } from "@/components/ui/some-uiux/illustrations/inspect/inspect";

export const title = "Approval";

export default function ApprovalExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <InspectApproval link={{ href: "/docs/approval-prompt", label: "Open component" }} />
    </div>
  );
}
