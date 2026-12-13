"use client";

import { useState } from "react";
import { LedMatrix, loader, pulse, snake, wave } from "@/components/ui/some-uiux/led-matrix/led-matrix";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "LED Matrix";
export const flush = true;

const ANIMATIONS = [
  { name: "Loader", frames: loader, fps: 14 },
  { name: "Pulse", frames: pulse, fps: 12 },
  { name: "Wave", frames: wave, fps: 16 },
  { name: "Snake", frames: snake, fps: 18 },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function LedMatrixExample() {
  const [shape, setShape] = useState<"circle" | "square">("circle");
  const [glow, setGlow] = useState<"auto" | "on" | "off">("auto");
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className="grid grid-cols-2 gap-4 px-6 py-12 sm:grid-cols-4 sm:px-10">
        {ANIMATIONS.map((a) => (
          <figure key={a.name} className="flex flex-col items-center gap-3 rounded-xl border bg-card px-4 py-5">
            <LedMatrix rows={7} cols={7} frames={a.frames} fps={a.fps} size={9} gap={3} shape={shape} glow={glow === "auto" ? "auto" : glow === "on"} paused={paused} label={`${a.name} animation`} className="text-[color:var(--su-accent,var(--primary))]" />
            <figcaption className="text-[12.5px] text-muted-foreground">{a.name}</figcaption>
          </figure>
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as "circle" | "square")}
              options={[
                { value: "circle", label: "Circle" },
                { value: "square", label: "Square" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Glow">
            <SegmentedControl
              aria-label="Glow"
              size="sm"
              value={glow}
              onValueChange={(v) => setGlow(v as "auto" | "on" | "off")}
              options={[
                { value: "auto", label: "Auto" },
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} icon={paused ? <Check /> : undefined} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Paused
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
