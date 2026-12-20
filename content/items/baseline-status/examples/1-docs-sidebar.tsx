"use client";

import { BaselineStatus } from "@/components/ui/some-uiux/baseline-status/baseline-status";

export const title = "Docs sidebar card";

export default function DocsSidebarExample() {
  return (
    <div className="grid place-items-center gap-4 px-4 py-10 sm:grid-cols-2 sm:items-start sm:px-8">
      <BaselineStatus
        variant="card"
        status="newly"
        since="Apr 2024"
        feature="Popover API"
        check="popover"
        footer={<p className="border-t border-border pt-3 text-[12px] text-muted-foreground">Used by the menu and tooltip on this page. Older browsers get a plain toggle. Support data as of October 2025.</p>}
      />
      <BaselineStatus
        variant="card"
        status="limited"
        feature="field-sizing: content"
        check="field-sizing"
        footer={<p className="border-t border-border pt-3 text-[12px] text-muted-foreground">The comment box grows with its text where supported, and scrolls elsewhere. Support data as of October 2025.</p>}
      />
    </div>
  );
}
