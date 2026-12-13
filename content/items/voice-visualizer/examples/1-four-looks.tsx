"use client";

import { useEffect, useState } from "react";
import { VoiceVisualizer, type AgentState, type VoiceVisualizerVariant } from "@/components/ui/some-uiux/voice-visualizer/voice-visualizer";
import { AGENT_STATE_LABELS } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";

export const title = "Four looks through a turn";

/** One turn of a call: the agent connects, listens, thinks, answers, and listens again. */
const TURN: { state: AgentState; ms: number }[] = [
  { state: "connecting", ms: 2400 },
  { state: "listening", ms: 3200 },
  { state: "thinking", ms: 2000 },
  { state: "speaking", ms: 4200 },
];
const LOOKS: { variant: VoiceVisualizerVariant; name: string; note: string }[] = [
  { variant: "radial", name: "Radial", note: "A ring of bars" },
  { variant: "grid", name: "Grid", note: "A dot matrix" },
  { variant: "aura", name: "Aura", note: "A glowing swirl" },
  { variant: "wave", name: "Wave", note: "One line" },
];

export default function FourLooksExample() {
  const [i, setI] = useState(3);
  useEffect(() => {
    const id = window.setTimeout(() => setI((x) => (x + 1) % TURN.length), TURN[i]!.ms);
    return () => window.clearTimeout(id);
  }, [i]);
  const state = TURN[i]!.state;
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-8">
      <p role="status" className="text-[13px] text-muted-foreground">
        The agent is <span className="font-medium text-foreground">{AGENT_STATE_LABELS[state].toLowerCase()}</span>
      </p>
      <ul className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
        {LOOKS.map((l) => (
          <li key={l.variant} className="flex flex-col items-center gap-2 rounded-2xl border bg-card px-3 pt-4 pb-3">
            <div className="flex h-24 w-full items-center justify-center">
              <VoiceVisualizer variant={l.variant} state={state} size={l.variant === "wave" ? 64 : 96} simulate announce={false} />
            </div>
            <div className="text-center">
              <div className="text-[13px] font-medium">{l.name}</div>
              <div className="text-[12px] text-muted-foreground">{l.note}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
