"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentFleet, type FleetAction, type FleetAgent } from "@/components/ui/some-uiux/agent-fleet/agent-fleet";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { createFleetDemo } from "../demo";

export const title = "Agent Fleet";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentFleetExample() {
  const demo = useMemo(() => createFleetDemo(), []);
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [density, setDensity] = useState<"comfortable" | "compact">("compact");
  const [sim, setSim] = useState(true);

  useEffect(() => demo.start(), [demo]);
  useEffect(() => (sim ? demo.play() : undefined), [demo, sim]);

  const onResolve = (agent: FleetAgent, action: FleetAction) => {
    if ((action === "retry" || action === "dismiss") && agent.source) demo.resolve(agent.source.actor, action);
  };

  return (
    <>
      <AgentFleet runs={demo.runs} layout={layout} density={density} onResolve={onResolve} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={(v) => setLayout(v as "list" | "grid")} options={[{ value: "list", label: "List" }, { value: "grid", label: "Grid" }]} />
          </PanelRow>
          {layout === "grid" && (
            <PanelRow label="Density">
              <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as "comfortable" | "compact")} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
            </PanelRow>
          )}
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" size="sm" icon={sim ? <Check /> : undefined} className={sim ? PRESSED : UNPRESSED} aria-pressed={sim} onClick={() => setSim(!sim)}>
            Run the simulation
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={demo.ask}>
              Ask for approval
            </Button>
            <Button variant="secondary" size="sm" onClick={demo.toggleFailure}>
              Toggle a failure
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
