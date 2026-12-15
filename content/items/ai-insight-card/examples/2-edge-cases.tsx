"use client";

import { useState } from "react";
import { AiInsightCard } from "@/components/ui/some-uiux/ai-insight-card/ai-insight-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { LONG_INSIGHT, SIGNUPS, wait } from "./demo-data";

export const title = "Edge cases";

type Case = "long" | "error" | "flat";

export default function EdgeCasesExample() {
  const [kase, setKase] = useState<Case>("long");
  return (
    <>
      <div className="mx-auto w-full max-w-[600px] p-4 sm:p-6">
        <div tabIndex={0} role="region" aria-label="Edge case" className="max-h-[560px] overflow-y-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {kase === "long" ? (
          <AiInsightCard key="long" {...SIGNUPS} title="Self-serve sign-ups across every marketing site and template gallery" defaultOpen insight={LONG_INSIGHT} />
        ) : kase === "error" ? (
          <AiInsightCard
            key="error"
            {...SIGNUPS}
            explain={async ({ signal }) => {
              await wait(900, signal);
              throw new Error("No events were recorded for this range yet.");
            }}
          />
        ) : (
          <AiInsightCard key="flat" title="Seats in use" period="Today" value={240} previous={240} comparisonLabel="same as yesterday" series={[240, 240, 240, 240, 240, 240]} range={["6 days ago", "Today"]} insight={{ segments: [{ text: "Nothing changed: no seats were added or removed in the last six days." }], drivers: [] }} />
        )}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl aria-label="Case" value={kase} onValueChange={(v) => setKase(v as Case)} options={[{ value: "long", label: "Long" }, { value: "error", label: "Fails" }, { value: "flat", label: "Flat" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
