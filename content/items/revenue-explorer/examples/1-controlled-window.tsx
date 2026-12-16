"use client";

import { useState } from "react";
import { RevenueExplorer, summarize, type RevenueWindow } from "@/components/ui/some-uiux/revenue-explorer/revenue-explorer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MONTHS } from "./demo-data";

export const title = "Window kept by the page";

// Named windows a report might link to: the indexes are months in MONTHS (June 2024 is 0).
const WINDOWS: Record<string, RevenueWindow> = { "price-change": [7, 13], "fy-2025": [7, 18], recent: [24, 29] };

export default function RevenueExplorerControlled() {
  const [win, setWin] = useState<RevenueWindow>(WINDOWS["price-change"]!);
  const s = summarize(MONTHS, win);
  const named = Object.keys(WINDOWS).find((k) => WINDOWS[k]![0] === win[0] && WINDOWS[k]![1] === win[1]) ?? "custom";
  return (
    <>
      <div className="mx-auto w-full max-w-[820px] p-4 sm:p-6">
        <RevenueExplorer months={MONTHS} window={win} onWindowChange={setWin} defaultCompare title="Revenue around the 2025 price change" />
        <p className="mt-3 text-[13px] text-muted-foreground tabular-nums">
          Window {win[0]} to {win[1]}: churn averaged {(s.churnRate * 100).toFixed(2)}% a month.
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Window">
            <SegmentedControl
              aria-label="Window"
              size="sm"
              value={named}
              onValueChange={(v) => WINDOWS[v] && setWin(WINDOWS[v]!)}
              options={[
                { value: "price-change", label: "Price change" },
                { value: "fy-2025", label: "FY 2025" },
                { value: "recent", label: "Last 6" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
