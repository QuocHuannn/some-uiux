"use client";

import { useEffect, useState } from "react";
import { AgentAvatar, useMicAmplitude, useSimulatedAmplitude, type AgentAvatarState } from "@/components/ui/some-uiux/illustrations/agent-avatar/agent-avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Avatar";
export const flush = true;

const STATES: AgentAvatarState[] = ["idle", "listening", "thinking", "speaking", "error", "happy"];
const CAPTIONS: Record<AgentAvatarState, string> = {
  idle: "Hi, I'm Pebble. Ask me anything.",
  listening: "Go ahead, I'm listening",
  thinking: "Let me check that for you",
  speaking: "Your order ships Thursday",
  error: "Sorry, something went wrong",
  happy: "Glad that helped!",
};
const SCRIPT: [AgentAvatarState, number][] = [
  ["idle", 2400],
  ["listening", 3900],
  ["thinking", 2200],
  ["speaking", 4400],
];
const ACCENTS = [
  { value: "violet", label: "Violet", swatch: "linear-gradient(135deg,#6366f1,#8b5cf6)", hue: "#6366f1", accent: "#8b5cf6" },
  { value: "blue", label: "Blue", swatch: "linear-gradient(135deg,#0ea5e9,#6366f1)", hue: "#3b82f6", accent: "#60a5fa" },
  { value: "teal", label: "Teal", swatch: "linear-gradient(135deg,#14b8a6,#0ea5e9)", hue: "#06b6d4", accent: "#2dd4bf" },
  { value: "magenta", label: "Magenta", swatch: "linear-gradient(135deg,#ec4899,#8b5cf6)", hue: "#c026d3", accent: "#f472b6" },
];
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function AgentAvatarExample() {
  const [state, setState] = useState<AgentAvatarState>("idle");
  const [shape, setShape] = useState<"head" | "cloud">("head");
  const [eyes, setEyes] = useState<"auto" | "pill" | "round">("auto");
  const [voice, setVoice] = useState<"simulated" | "microphone">("simulated");
  const [accent, setAccent] = useState(ACCENTS[0]!);
  const [play, setPlay] = useState(true);
  const [follow, setFollow] = useState(true);

  useEffect(() => {
    if (!play) return;
    let i = 0;
    let id = 0;
    const step = () => {
      const [s, ms] = SCRIPT[i % SCRIPT.length]!;
      setState(s);
      i++;
      id = window.setTimeout(step, i === 1 ? 4000 : ms);
    };
    step();
    return () => window.clearTimeout(id);
  }, [play]);

  const sim = useSimulatedAmplitude(voice === "simulated" && (state === "listening" || state === "speaking"));
  const mic = useMicAmplitude(voice === "microphone");
  const amplitude = voice === "microphone" ? mic.amplitude : sim;

  return (
    <>
      <div className="relative overflow-hidden rounded-t-[15px] bg-[radial-gradient(70%_80%_at_50%_40%,color-mix(in_srgb,var(--foreground)_4%,transparent),transparent_70%)] dark:bg-[#08070f] dark:[background-image:radial-gradient(60%_70%_at_50%_42%,rgb(99_102_241/.12),transparent_70%)]">
        <div className="grid place-items-center px-4 pb-[23px] pt-8">
          <AgentAvatar
            size="lg"
            state={state}
            shape={shape}
            eyes={eyes === "auto" ? undefined : eyes}
            amplitude={amplitude}
            hue={accent.hue}
            accent={accent.accent}
            followPointer={follow}
            label="Pebble, a demo agent"
          />
          <p className="mt-[5px] text-center text-[15px] font-medium tracking-tight" aria-live="polite">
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
                setState(v as AgentAvatarState);
              }}
              options={STATES.map((s) => ({ value: s, label: cap(s) }))}
            />
          </PanelRow>
          <PanelRow label="Shape">
            <SegmentedControl aria-label="Shape" size="sm" value={shape} onValueChange={(v) => setShape(v as typeof shape)} options={[{ value: "head", label: "Head" }, { value: "cloud", label: "Cloud" }]} />
          </PanelRow>
          <PanelRow label="Eyes">
            <SegmentedControl
              aria-label="Eyes"
              size="sm"
              value={eyes}
              onValueChange={(v) => setEyes(v as typeof eyes)}
              options={[
                { value: "auto", label: "Round (default)" },
                { value: "pill", label: "Pill" },
                { value: "round", label: "Round" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Voice">
            <SegmentedControl aria-label="Voice" size="sm" value={voice} onValueChange={(v) => setVoice(v as typeof voice)} options={[{ value: "simulated", label: "Simulated" }, { value: "microphone", label: "Microphone" }]} />
          </PanelRow>
          {/* not a PanelRow: its scroll wrapper would clip the selection ring */}
          <div className="contents">
            <span className="text-[12.5px] text-muted-foreground">Accent</span>
            <div role="radiogroup" aria-label="Accent" className="flex items-center gap-3.5 justify-self-start p-1">
              {ACCENTS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={accent.value === c.value}
                  aria-label={c.label}
                  onClick={() => setAccent(c)}
                  className="size-5 rounded-full outline-offset-[3px] aria-checked:outline-[3px] aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </div>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-1.5 pb-px">
          <Button variant="secondary" size="sm" aria-pressed={play} className={play ? PRESSED : UNPRESSED} icon={play ? <Check /> : undefined} onClick={() => setPlay((p) => !p)}>
            Play a conversation
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={follow} className={follow ? PRESSED : UNPRESSED} icon={follow ? <Check /> : undefined} onClick={() => setFollow((p) => !p)}>
            Follow pointer
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
