"use client";

import { useMemo, useState } from "react";
import { DealPipeline } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { DEALS, STAGES, TODAY } from "./demo-data";

export const title = "Deal Pipeline";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function DealPipelineExample() {
  const [lockWon, setLockWon] = useState(false);
  const stages = useMemo(() => STAGES.map((s) => (s.id === "won" ? { ...s, locked: lockWon } : s)), [lockWon]);
  return (
    <>
      <DealPipeline title="Pipeline" stages={stages} defaultDeals={DEALS} today={TODAY} surface="none" className="p-2" />
      <ExamplePanel>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={lockWon} icon={lockWon ? <Check /> : undefined} className={lockWon ? PRESSED : UNPRESSED} onClick={() => setLockWon((v) => !v)}>
            Won is filled by the system
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
