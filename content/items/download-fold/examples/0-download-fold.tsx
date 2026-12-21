"use client";

import { useState } from "react";
import { DownloadFold } from "@/components/ui/some-uiux/download-fold/download-fold";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Download Fold";
export const flush = true;

const SPEEDS = [
  { value: "2400", label: "Fast line" },
  { value: "7000", label: "Slow line" },
];

// The transfer is simulated here so the demo never downloads anything; see "Real file" for a real fetch.
export default function DownloadFoldExample() {
  const [speed, setSpeed] = useState("2400");
  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-10">
      <div className="grid gap-4 rounded-xl border border-border bg-card px-4 pb-14 pt-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight">Allotment handbook</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Plot rules, the water rota and the seed swap dates for spring.</p>
        </div>
        <div className="grid justify-items-center">
          <DownloadFold key={speed} href="/handbook/allotment-handbook-2027.pdf" filename="allotment-handbook-2027.pdf" detail="PDF · 18 pages" simulate={Number(speed)} />
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl aria-label="Connection" size="sm" options={SPEEDS} value={speed} onValueChange={setSpeed} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
