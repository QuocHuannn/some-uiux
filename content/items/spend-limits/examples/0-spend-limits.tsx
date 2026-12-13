"use client";

import { useState } from "react";
import { SpendLimits, type ProjectSpend, type SpendLimitConfig } from "@/components/ui/some-uiux/spend-limits/spend-limits";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Spend Limits";

const PROJECTS: ProjectSpend[] = [
  { id: "support", name: "Support agent", spend: 1842.1, limit: 2500 },
  { id: "review", name: "Code review bot", spend: 912.35, limit: 1000 },
  { id: "research", name: "Research assistant", spend: 498.15, limit: null },
  { id: "evals", name: "Nightly evals", spend: 160, limit: 150 },
];

const CHANNELS = { emails: ["finance@halden.example", "mara@halden.example"], webhook: "https://hooks.halden.example/spend" };

const CONFIGS: Record<State, SpendLimitConfig> = {
  under: { mode: "hard", amount: 10_000, cancelInFlight: false, alerts: [50, 80, 100], ...CHANNELS },
  reached: { mode: "hard", amount: 3_400, cancelInFlight: true, alerts: [50, 80, 100], ...CHANNELS },
  none: { mode: "none", amount: null, cancelInFlight: false, alerts: [1_000, 5_000], emails: ["finance@halden.example"], webhook: "" },
};

type State = "under" | "reached" | "none";
type Outcome = "ok" | "fail";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function SpendLimitsExample() {
  const [state, setState] = useState<State>("under");
  const [outcome, setOutcome] = useState<Outcome>("ok");
  const settle = async () => {
    await wait(700);
    if (outcome === "fail") throw new Error("Could not reach the billing service. Nothing was changed.");
  };
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] px-1 py-6 sm:px-0">
        <SpendLimits
          key={state}
          spend={3412.6}
          forecast={8816}
          periodLabel="December 2026"
          resetsOn="Jan 1"
          defaultConfig={CONFIGS[state]}
          projects={PROJECTS}
          queued={state === "reached" ? 128 : 0}
          reachedAt={state === "reached" ? "Dec 12, 09:41 UTC" : undefined}
          onSave={settle}
          onResolve={settle}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              size="sm"
              aria-label="State"
              value={state}
              onValueChange={(v) => setState(v as State)}
              options={[
                { value: "under", label: "Under limit" },
                { value: "reached", label: "Limit reached" },
                { value: "none", label: "No limit" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Save">
            <SegmentedControl
              size="sm"
              aria-label="Save"
              value={outcome}
              onValueChange={(v) => setOutcome(v as Outcome)}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
