"use client";

import { RevenueExplorer } from "@/components/ui/some-uiux/revenue-explorer/revenue-explorer";
import { MONTHS } from "./demo-data";

export const title = "Revenue Explorer";

export default function RevenueExplorerExample() {
  return (
    <div className="mx-auto w-full max-w-[820px] p-4 sm:p-6">
      <RevenueExplorer months={MONTHS} />
    </div>
  );
}
