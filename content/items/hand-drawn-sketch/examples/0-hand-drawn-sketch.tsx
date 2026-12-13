"use client";

import { useState } from "react";
import { HandDrawnSketch, type SketchScene } from "@/components/ui/some-uiux/hand-drawn-sketch/hand-drawn-sketch";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Hand-drawn Sketch";
export const flush = true;

const ROUGH = { neat: 0.4, sketchy: 1, wild: 1.8 } as const;

export default function HandDrawnSketchExample() {
  const [scene, setScene] = useState<SketchScene>("agent-flow");
  const [rough, setRough] = useState<keyof typeof ROUGH>("sketchy");
  const [hatch, setHatch] = useState(true);
  const [loop, setLoop] = useState(true);
  const [paused, setPaused] = useState(false);
  const [take, setTake] = useState(0);

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:px-8 sm:py-12">
        <HandDrawnSketch key={take} scene={scene} roughness={ROUGH[rough]} hatch={hatch} loop={loop} paused={paused} className="max-w-[560px]" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scene">
            <SegmentedControl
              aria-label="Scene"
              size="sm"
              value={scene}
              onValueChange={(v) => setScene(v as SketchScene)}
              options={[
                { value: "agent-flow", label: "Agent flow" },
                { value: "dashboard", label: "Dashboard" },
                { value: "chat", label: "Chat" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Roughness">
            <SegmentedControl
              aria-label="Roughness"
              size="sm"
              value={rough}
              onValueChange={(v) => setRough(v as keyof typeof ROUGH)}
              options={[
                { value: "neat", label: "Neat" },
                { value: "sketchy", label: "Sketchy" },
                { value: "wild", label: "Wild" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={hatch} className={hatch ? PRESSED : UNPRESSED} onClick={() => setHatch((h) => !h)}>
            Hatch
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={loop} className={loop ? PRESSED : UNPRESSED} onClick={() => setLoop((l) => !l)}>
            Loop
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
          <Button variant="secondary" size="sm" className={UNPRESSED} onClick={() => setTake((t) => t + 1)}>
            Redraw
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
