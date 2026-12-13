"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TextAnimate, type TextAnimateBy, type TextAnimateDirection, type TextAnimatePreset } from "@/components/ui/some-uiux/text-animate/text-animate";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Text Animate";

const PRESETS: TextAnimatePreset[] = ["fade", "blur", "slide", "scale"];
const DIRECTIONS: TextAnimateDirection[] = ["up", "down", "left", "right"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function TextAnimateExample() {
  const [by, setBy] = useState<TextAnimateBy>("word");
  const [preset, setPreset] = useState<TextAnimatePreset>("blur");
  const [direction, setDirection] = useState<TextAnimateDirection>("up");

  // Remounting with a new key plays the entrance again, so every control change replays it.
  const key = `${by}-${preset}-${direction}`;

  return (
    <div className="flex flex-col gap-3 py-8">
      <h3 className="max-w-[22ch] text-balance text-[32px] leading-tight font-semibold tracking-tight">
        <TextAnimate key={`h-${key}`} text={by === "line" ? "Agents that plan,\nrun and review\nevery change." : "Agents that plan, run and review every change."} by={by} preset={preset} direction={direction} />
      </h3>
      <p className="max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">
        <TextAnimate
          key={`p-${key}`}
          text="Each step is checked before it ships, and you see why it was done."
          preset="fade"
          delay={by === "char" ? 900 : 450}
        />
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="By">
            <SegmentedControl
              aria-label="By"
              size="sm"
              value={by}
              onValueChange={(v) => setBy(v as TextAnimateBy)}
              options={[
                { value: "word", label: "Word" },
                { value: "char", label: "Letter" },
                { value: "line", label: "Line" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Preset">
            <SegmentedControl aria-label="Preset" size="sm" value={preset} onValueChange={(v) => setPreset(v as TextAnimatePreset)} options={PRESETS.map((p) => ({ value: p, label: cap(p) }))} />
          </PanelRow>
          <PanelRow label="Direction">
            <SegmentedControl aria-label="Direction" size="sm" value={direction} onValueChange={(v) => setDirection(v as TextAnimateDirection)} options={DIRECTIONS.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
