"use client";

import { useState } from "react";
import { RunPulse } from "@/components/ui/some-uiux/illustrations/run-pulse";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Run Pulse";
export const flush = true;

const LEAD = { name: "Lead", model: "Atlas" };
const AGENTS = [
  { name: "Researcher", model: "Lumen" },
  { name: "Writer", model: "Nova 5" },
  { name: "Coder", model: "Atlas" },
  { name: "Reviewer", model: "Atlas" },
];
const TOOLS = [
  { name: "Web search", agent: 0 },
  { name: "Pagebook", agent: 0 },
  { name: "Huddle", agent: 1 },
  { name: "Forge", agent: 2 },
  { name: "Main DB", agent: 2 },
  { name: "Ticketry", agent: 3 },
];
const GROW = { name: "Canvasly" };

export default function RunPulseExample() {
  const [speed, setSpeed] = useState("1");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="px-4 py-6">
        <RunPulse size="lg" lead={LEAD} agents={AGENTS} tools={TOOLS} grow={GROW} speed={Number(speed)} paused={paused} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            {paused ? "Play" : "Pause"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
