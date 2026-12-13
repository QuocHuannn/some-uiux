"use client";

import { useState } from "react";
import { AgentBuild } from "@/components/ui/some-uiux/agent-build/agent-build";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Build";

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 flex-none text-[color-mix(in_srgb,var(--primary)_80%,var(--foreground))]">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const FEATURES = ["Unlimited projects and agents", "Run history for 90 days", "SSO and audit log", "Support in one business day"];

/** The section the agents build: one offer on a hairline card. */
function TeamPlan() {
  return (
    <div className="w-full">
      <div role="group" aria-labelledby="team-plan" className="relative w-full max-w-[380px] rounded-2xl text-card-foreground">
        <div className="rounded-2xl border bg-card p-6 [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]">
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-1.5">
              <h3 id="team-plan" className="text-[16px] font-semibold tracking-tight">
                Team
              </h3>
              <p className="text-[14px] leading-relaxed text-muted-foreground">For teams that ship agent features every week.</p>
            </header>
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-[44px] leading-[1.15] font-semibold tracking-[-0.035em] tabular-nums">$24</span>
              <span className="text-[14px] text-muted-foreground">per seat / month</span>
            </p>
            <Button className="w-full">Start a 14-day trial</Button>
            <ul className="flex flex-col gap-3 border-t pt-5 text-[14px] [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]">
              {FEATURES.map((f) => (
                <li key={f} className="flex gap-2.5 leading-snug">
                  <Check />
                  <span className="min-w-0">{f}</span>
                </li>
              ))}
            </ul>
            <p className="-mt-2 text-[12.5px] leading-snug text-muted-foreground">No card needed for the trial.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const SPEEDS = { "0.5x": 0.5, "1x": 1, "2x": 2 } as const;

export default function AgentBuildExample() {
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("1x");
  const [run, setRun] = useState(0);
  return (
    <div className="mx-auto w-full max-w-[420px] py-2">
      <AgentBuild target={<TeamPlan />} speed={SPEEDS[speed]} replay={run} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={(v) => setSpeed(v as keyof typeof SPEEDS)} options={Object.keys(SPEEDS).map((k) => ({ value: k, label: k }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Build again
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
