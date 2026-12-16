"use client";

import { RetentionExplorer } from "@/components/ui/some-uiux/retention-explorer/retention-explorer";
import { SEGMENTS } from "./demo-data";

export const title = "Retention Explorer";

export default function RetentionExplorerExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
      <RetentionExplorer segments={SEGMENTS} unit="teams" description="Teams with at least one active member each month after signing up, through November 2026." />
    </div>
  );
}
