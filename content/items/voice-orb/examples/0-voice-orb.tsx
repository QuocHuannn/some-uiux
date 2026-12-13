"use client";

import { useEffect, useState } from "react";
import { VoiceOrb, useMicAmplitude, useSimulatedAmplitude, type VoiceOrbState } from "@/components/ui/some-uiux/illustrations/voice-orb/voice-orb";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Voice Orb";
export const flush = true;

const STATES: VoiceOrbState[] = ["idle", "listening", "thinking", "speaking"];
const CAPTIONS: Record<VoiceOrbState, string> = {
  idle: "Ready when you are",
  listening: "Go ahead, I'm listening",
  thinking: "Looking that up",
  speaking: "Your order ships Thursday",
};
const SCRIPT: [VoiceOrbState, number][] = [
  ["idle", 2400],
  ["listening", 3900],
  ["thinking", 2200],
  ["speaking", 4400],
];
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function VoiceOrbExample() {
  const [state, setState] = useState<VoiceOrbState>("idle");
  const [look, setLook] = useState<"particles" | "fluid">("particles");
  const [play, setPlay] = useState(true);
  const [mic, setMic] = useState(false);

  useEffect(() => {
    if (!play) return;
    let i = 0;
    let id = 0;
    const step = () => {
      const [s, ms] = SCRIPT[i % SCRIPT.length]!;
      setState(s);
      i++;
      id = window.setTimeout(step, i === 1 ? 1000 : ms);
    };
    step();
    return () => window.clearTimeout(id);
  }, [play]);

  const sim = useSimulatedAmplitude(state === "listening" || state === "speaking");
  const micIn = useMicAmplitude(mic);
  const amplitude = mic && micIn.active ? micIn.amplitude : sim;

  return (
    <>
      <div className="relative overflow-hidden rounded-t-[15px] bg-[#f5f4fc] [background-image:radial-gradient(60%_70%_at_50%_42%,rgb(99_102_241/.14),transparent_70%)] dark:bg-[#08070f] dark:[background-image:radial-gradient(60%_70%_at_50%_42%,rgb(99_102_241/.10),transparent_70%)]">
        <div className="grid place-items-center px-4 pb-6 pt-10">
          <VoiceOrb variant={look} state={state} amplitude={amplitude} size={340} label="Voice assistant" />
          <p className="mt-1 text-[15px] font-medium tracking-tight text-foreground/85" aria-live="polite">
            {CAPTIONS[state]}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => {
                setPlay(false);
                setState(v as VoiceOrbState);
              }}
              options={STATES.map((s) => ({ value: s, label: cap(s) }))}
            />
          </PanelRow>
          <PanelRow label="Look">
            <SegmentedControl aria-label="Look" size="sm" value={look} onValueChange={(v) => setLook(v as typeof look)} options={[{ value: "particles", label: "Particles" }, { value: "fluid", label: "Fluid" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={play} className={play ? PRESSED : UNPRESSED} icon={play ? <Check /> : undefined} onClick={() => setPlay((p) => !p)}>
            Play a conversation
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={mic} className={mic ? PRESSED : UNPRESSED} icon={mic ? <Check /> : undefined} onClick={() => setMic((p) => !p)}>
            Use microphone
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
