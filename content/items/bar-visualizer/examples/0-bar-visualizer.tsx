"use client";

import { useState } from "react";
import { BarVisualizer, type AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
import { useMicrophone } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Bar Visualizer";
export const flush = true;

const STATES: { value: AgentState; label: string }[] = [
  { value: "connecting", label: "Connecting" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
  { value: "speaking", label: "Speaking" },
  { value: "idle", label: "Idle" },
];

export default function BarVisualizerExample() {
  const [state, setState] = useState<AgentState>("speaking");
  const [bars, setBars] = useState("15");
  const mic = useMicrophone();
  const live = mic.status === "live";

  return (
    <>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-10 sm:px-8">
        <BarVisualizer state={state} barCount={Number(bars)} stream={mic.stream} simulate={!live} className="h-40" />
        <p className="min-h-5 text-center text-[12.5px] text-muted-foreground">
          {mic.error ?? (live ? "Listening and speaking follow your microphone." : "Listening and speaking follow a simulated voice.")}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as AgentState)} options={STATES} />
          </PanelRow>
          <PanelRow label="Bars">
            <SegmentedControl
              aria-label="Bars"
              size="sm"
              value={bars}
              onValueChange={setBars}
              options={[
                { value: "7", label: "7" },
                { value: "15", label: "15" },
                { value: "25", label: "25" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" loading={mic.status === "requesting"} onClick={() => (live ? mic.stop() : void mic.start())}>
            {live ? "Stop my microphone" : "Use my microphone"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
