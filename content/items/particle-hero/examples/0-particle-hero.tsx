"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ParticleHero, type ParticleScene, type ParticleStage } from "@/components/ui/some-uiux/illustrations/particle-hero/particle-hero";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Particle Hero";
export const flush = true;

const ACCENTS = [
  { name: "Sky", value: "#7dd3fc" },
  { name: "Violet", value: "#a78bfa" },
  { name: "Green", value: "#34d399" },
  { name: "Primary", value: "var(--primary)" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ParticleHeroExample() {
  const [scene, setScene] = useState<ParticleScene>("answer");
  const [stage, setStage] = useState<ParticleStage>("dark");
  const [speed, setSpeed] = useState(1);
  const [accent, setAccent] = useState(ACCENTS[0]!.value);
  const [interactive, setInteractive] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className="w-full p-4 sm:p-8 sm:pt-[31px]">
        <ParticleHero scene={scene} stage={stage} speed={speed} accent={accent} interactive={interactive} paused={paused} onPausedChange={setPaused} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scene">
            <SegmentedControl aria-label="Scene" size="sm" value={scene} onValueChange={(v) => setScene(v as ParticleScene)} options={[{ value: "answer", label: "Answer" }, { value: "network", label: "Network" }]} />
          </PanelRow>
          <PanelRow label="Stage">
            <SegmentedControl aria-label="Stage" size="sm" value={stage} onValueChange={(v) => setStage(v as ParticleStage)} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "auto", label: "Auto" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <div className="flex min-w-0 items-center gap-2.5">
              <Slider aria-label="Speed" size="sm" min={0.25} max={2} step={0.25} value={speed} onValueChange={setSpeed} hideValue className="w-32 min-w-32 flex-none sm:w-40 sm:min-w-40" />
              <span className="w-8 text-xs text-muted-foreground tabular-nums">{speed}x</span>
            </div>
          </PanelRow>
          <PanelRow label="Accent">
            <div className="flex items-center gap-1.5" role="group" aria-label="Accent">
              {ACCENTS.map((a) => (
                <button
                  key={a.name}
                  type="button"
                  aria-label={a.name}
                  title={a.name}
                  aria-pressed={accent === a.value}
                  onClick={() => setAccent(a.value)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${accent === a.value ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: a.value }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={interactive} icon={interactive ? <Check /> : undefined} className={interactive ? PRESSED : UNPRESSED} onClick={() => setInteractive((v) => !v)}>
            Pointer and click
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check /> : undefined} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((v) => !v)}>
            Paused
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
