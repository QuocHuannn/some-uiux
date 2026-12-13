"use client";

import { HeatmapCard } from "@/components/ui/some-uiux/heatmap-card/heatmap-card";
import { COLUMNS, PERIODS, ROWS } from "../data";

export const title = "Heatmap Card";

const GridIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="5" height="5" rx="1" />
    <rect x="9" y="2" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </svg>
);

export default function HeatmapCardExample() {
  return (
    <div className="w-full max-w-[760px] p-2 sm:p-4" style={{ "--su-accent": "oklch(0.585 0.2 277)", "--su-accent-foreground": "white" } as React.CSSProperties}>
      <HeatmapCard title="Agent runs" icon={<GridIcon />} rows={ROWS} columns={COLUMNS} periods={PERIODS} unit="runs" columnLabelEvery={3} />
    </div>
  );
}
