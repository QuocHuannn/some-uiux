"use client";

import { useState } from "react";
import { VoiceVisualizer, type AgentState, type VisualizerMotion, type VoiceVisualizerVariant } from "@/components/ui/some-uiux/voice-visualizer/voice-visualizer";
import { useMicrophone } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Voice Visualizer";
export const flush = true;

const STATES: { value: AgentState; label: string }[] = [
  { value: "connecting", label: "Connecting" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
  { value: "speaking", label: "Speaking" },
  { value: "idle", label: "Idle" },
];

export default function VoiceVisualizerExample() {
  const [variant, setVariant] = useState<VoiceVisualizerVariant>("radial");
  const [state, setState] = useState<AgentState>("speaking");
  const [size, setSize] = useState<"sm" | "md" | "lg">("lg");
  const [motion, setMotion] = useState<VisualizerMotion | "auto">("auto");
  const mic = useMicrophone();
  const live = mic.status === "live";

  return (
    <>
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-10 sm:px-8">
        <div className="flex h-56 w-full items-center justify-center">
          <VoiceVisualizer variant={variant} state={state} size={size} motion={motion} stream={mic.stream} simulate={!live} className={variant === "wave" ? "max-w-md" : undefined} />
        </div>
        <p className="min-h-5 text-center text-[12.5px] text-muted-foreground">
          {mic.error ?? (live ? "Speaking follows your microphone." : "Speaking follows a simulated voice.")}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Look">
            <SegmentedControl
              aria-label="Look"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as VoiceVisualizerVariant)}
              options={[
                { value: "radial", label: "Radial" },
                { value: "grid", label: "Grid" },
                { value: "wave", label: "Wave" },
                { value: "aura", label: "Aura" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as AgentState)} options={STATES} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md" | "lg")} options={(["sm", "md", "lg"] as const).map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as VisualizerMotion | "auto")}
              options={[
                { value: "auto", label: "Auto" },
                { value: "calm", label: "Calm" },
                { value: "still", label: "Still" },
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
