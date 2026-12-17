"use client";

import { useEffect, useRef, useState } from "react";
import { AiMascot, MASCOT_STATUSES, type MascotCharacter, type MascotStatus, type MascotTone } from "@/components/ui/some-uiux/ai-mascot/ai-mascot";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useInView, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "AI Mascot";
export const flush = true;

/** What the helper on a recipe site says it is up to. */
const CAPTION: Record<MascotStatus, string> = {
  idle: "Ask Basil about tonight's dinner",
  listening: "Basil is hearing you out",
  thinking: "Checking what is in season",
  writing: "Putting the shopping list together",
  done: "List saved to your phone",
  error: "The pantry sync timed out",
};

/** The demo run: each status and how long it holds, in ms. */
const RUN: [MascotStatus, number][] = [
  ["idle", 2200],
  ["listening", 2600],
  ["thinking", 2900],
  ["writing", 4200],
  ["done", 2600],
  ["idle", 1800],
  ["thinking", 2200],
  ["error", 2600],
];

const word = (s: MascotStatus) => s[0]!.toUpperCase() + s.slice(1);

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <Button variant="secondary" size="sm" aria-pressed={on} className={on ? PRESSED : UNPRESSED} onClick={onClick}>
      {children}
    </Button>
  );
}

export default function AiMascotExample() {
  const [character, setCharacter] = useState<MascotCharacter>("sprout");
  const [status, setStatus] = useState<MascotStatus>("idle");
  const [tone, setTone] = useState<MascotTone>("color");
  const [auto, setAuto] = useState(true);
  const [follow, setFollow] = useState(true);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage);
  const visible = usePageVisible();
  const shown = auto ? RUN[step % RUN.length]![0] : status;

  // The scripted run steps only on screen, in a visible tab and while not paused, and resumes where it stopped.
  useEffect(() => {
    if (!auto || paused || !inView || !visible) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), RUN[step % RUN.length]![1]);
    return () => window.clearTimeout(id);
  }, [auto, paused, inView, visible, step]);

  const pick = (s: MascotStatus) => {
    setAuto(false);
    setStatus(s);
  };
  const toggleAuto = () => {
    if (auto) setStatus(shown);
    setAuto(!auto);
  };

  return (
    <>
      <div ref={stage} className="grid place-items-center gap-5 px-4 pt-12 pb-10 sm:pt-16">
        <AiMascot character={character} status={shown} tone={tone} size={128} followPointer={follow} paused={paused} label="Basil" />
        <p className="min-h-5 text-center text-[13px] text-muted-foreground">{CAPTION[shown]}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Character">
            <SegmentedControl
              aria-label="Character"
              size="sm"
              value={character}
              onValueChange={(v) => setCharacter(v as MascotCharacter)}
              options={[
                { value: "sprout", label: "Sprout" },
                { value: "owl", label: "Owl" },
                { value: "pixel", label: "Pixel" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={shown} onValueChange={(v) => pick(v as MascotStatus)} options={MASCOT_STATUSES.map((s) => ({ value: s, label: word(s) }))} />
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl
              aria-label="Tone"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as MascotTone)}
              options={[
                { value: "color", label: "Color" },
                { value: "accent", label: "Accent" },
                { value: "neutral", label: "Neutral" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Toggle on={auto} onClick={toggleAuto}>
            Play a run
          </Toggle>
          <Toggle on={follow} onClick={() => setFollow((v) => !v)}>
            Follow pointer
          </Toggle>
          <Toggle on={paused} onClick={() => setPaused((v) => !v)}>
            Pause
          </Toggle>
        </div>
      </ExamplePanel>
    </>
  );
}
