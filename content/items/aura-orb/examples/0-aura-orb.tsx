"use client";

import { useEffect, useState } from "react";
import { AuraOrb, type AuraOrbState } from "@/components/ui/some-uiux/aura-orb/aura-orb";
import { useMicAmplitude, useSimulatedAmplitude } from "@/components/ui/some-uiux/illustrations/voice-orb/voice-orb";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Aura Orb";
export const flush = true;

const STATES: AuraOrbState[] = ["idle", "listening", "thinking", "speaking"];
const CAPTIONS: Record<AuraOrbState, string> = {
  idle: "Tap to talk",
  listening: "Go ahead, I'm listening",
  thinking: "Checking the run logs",
  speaking: "Two runs failed on the same tool call",
};
const SCRIPT: [AuraOrbState, number][] = [
  ["idle", 2400],
  ["listening", 3800],
  ["thinking", 2400],
  ["speaking", 4600],
];
const PALETTES: Record<string, [string, string, string, string] | undefined> = {
  aura: undefined,
  dusk: ["oklch(0.66 0.19 25)", "oklch(0.8 0.13 70)", "oklch(0.58 0.2 350)", "oklch(0.74 0.15 45)"],
  theme: ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"],
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function AuraOrbExample() {
  const [state, setState] = useState<AuraOrbState>("idle");
  const [size, setSize] = useState<"sm" | "md" | "lg">("lg");
  const [palette, setPalette] = useState("aura");
  const [play, setPlay] = useState(true);
  const [mic, setMic] = useState(false);

  useEffect(() => {
    if (!play) return;
    let i = 0;
    let id = 0;
    const step = () => {
      const [s, ms] = SCRIPT[i % SCRIPT.length] ?? ["idle", 2000];
      setState(s);
      i++;
      id = window.setTimeout(step, i === 1 ? 1000 : ms);
    };
    step();
    return () => window.clearTimeout(id);
  }, [play]);

  const sim = useSimulatedAmplitude(!mic && (state === "listening" || state === "speaking"));
  const micIn = useMicAmplitude(mic);
  const amplitude = mic && micIn.active ? micIn.amplitude : sim;

  return (
    <>
      <div className="grid min-h-[24rem] place-items-center bg-[radial-gradient(55%_60%_at_50%_45%,color-mix(in_oklab,var(--chart-1)_10%,transparent),transparent_70%)] px-4 py-12">
        <div className="grid justify-items-center gap-5">
          <AuraOrb state={state} amplitude={amplitude} size={size} colors={PALETTES[palette]} label="Voice assistant" />
          <p className="max-w-[32ch] text-center text-[15px] font-medium tracking-tight text-foreground/85" aria-live="polite">
            {mic && micIn.error ? micIn.error : CAPTIONS[state]}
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
                setState(v as AuraOrbState);
              }}
              options={STATES.map((s) => ({ value: s, label: cap(s) }))}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as typeof size)} options={["sm", "md", "lg"].map((s) => ({ value: s, label: s.toUpperCase() }))} />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl aria-label="Colours" size="sm" value={palette} onValueChange={setPalette} options={[{ value: "aura", label: "Aura" }, { value: "dusk", label: "Dusk" }, { value: "theme", label: "Chart tokens" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={play} className={play ? PRESSED : UNPRESSED} onClick={() => setPlay((p) => !p)}>
            Play a conversation
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={mic} className={mic ? PRESSED : UNPRESSED} onClick={() => setMic((p) => !p)}>
            Use microphone
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
