"use client";

import { useEffect, useState } from "react";
import { VoiceOrb, useSimulatedAmplitude, type VoiceOrbState } from "@/components/ui/some-uiux/illustrations/voice-orb/voice-orb";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In context";

const SCRIPT: [VoiceOrbState, number][] = [
  ["idle", 2400],
  ["listening", 3900],
  ["thinking", 2200],
  ["speaking", 4400],
];
const LABEL: Record<VoiceOrbState, string> = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function VoiceOrbInContext() {
  const [ended, setEnded] = useState(false);
  const [state, setState] = useState<VoiceOrbState>("idle");
  const [secs, setSecs] = useState(43);
  const [dictating, setDictating] = useState(false);

  useEffect(() => {
    if (ended) return;
    let i = 0;
    let id = 0;
    const step = () => {
      const [s, ms] = SCRIPT[i % SCRIPT.length]!;
      setState(s);
      i++;
      id = window.setTimeout(step, ms);
    };
    step();
    return () => window.clearTimeout(id);
  }, [ended]);
  useEffect(() => {
    if (ended) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ended]);

  const callAmp = useSimulatedAmplitude(!ended && (state === "listening" || state === "speaking"));
  const dictAmp = useSimulatedAmplitude(dictating);
  const shown: VoiceOrbState = ended ? "idle" : state;

  return (
    <div className="grid gap-4 py-2 sm:grid-cols-2">
      <div className="flex items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <VoiceOrb size={44} state={shown} amplitude={callAmp} paused={ended} label="Support agent" className="text-indigo-500 dark:text-indigo-300" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-medium">Support agent</div>
          <div className="text-[12px] text-muted-foreground tabular-nums">{ended ? "Call ended" : `${LABEL[state]} · ${clock(secs)}`}</div>
        </div>
        <Button variant={ended ? "secondary" : "destructive"} size="sm" onClick={() => (ended ? (setSecs(0), setEnded(false)) : setEnded(true))}>
          {ended ? "Call again" : "End"}
        </Button>
      </div>
      <div className="flex items-center gap-2 rounded-2xl border bg-card py-1.5 pl-4 pr-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <span className={dictating ? "min-w-0 flex-1 truncate text-[13.5px] text-foreground" : "min-w-0 flex-1 truncate text-[13.5px] text-muted-foreground"}>
          {dictating ? "Listening… tap to stop" : "Ask anything, or tap the orb to talk"}
        </span>
        <button
          type="button"
          aria-pressed={dictating}
          aria-label={dictating ? "Stop dictation" : "Start dictation"}
          onClick={() => setDictating((d) => !d)}
          className="grid size-10 flex-none place-items-center rounded-full transition-colors hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <VoiceOrb variant="fluid" size={40} state={dictating ? "listening" : "idle"} amplitude={dictAmp} label="Voice input" />
        </button>
      </div>
    </div>
  );
}
