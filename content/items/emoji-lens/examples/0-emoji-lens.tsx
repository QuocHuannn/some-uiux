"use client";

import { useState } from "react";
import { EmojiLens, type EmojiLensMode } from "@/components/ui/some-uiux/emoji-lens/emoji-lens";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Emoji Lens";
export const flush = true;

export default function EmojiLensExample() {
  const [mode, setMode] = useState<EmojiLensMode>("lens");
  const [cursor, setCursor] = useState("hide");
  const [radius, setRadius] = useState(120);

  return (
    <>
      <div className="flex h-[272px] items-center justify-center px-4">
        <EmojiLens text="Agents at work" mode={mode} hideCursor={cursor === "hide"} radius={radius} />
      </div>
      <ExamplePanel>
      <PanelControls>
        <PanelRow label="Mode">
          <SegmentedControl
            aria-label="Mode"
            size="sm"
            value={mode}
            onValueChange={(v) => setMode(v as EmojiLensMode)}
            options={[
              { value: "lens", label: "Lens" },
              { value: "pop", label: "Pop" },
              { value: "burst", label: "Burst" },
            ]}
          />
        </PanelRow>
        <PanelRow label="Radius">
          <div className="flex items-center gap-3">
            <div className="w-[160px]">
              <Slider aria-label="Radius" size="sm" value={radius} onValueChange={setRadius} min={40} max={240} step={4} hideValue />
            </div>
            <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{radius}px</span>
          </div>
        </PanelRow>
        <PanelRow label="Cursor">
          <SegmentedControl
            aria-label="Cursor"
            size="sm"
            value={cursor}
            onValueChange={setCursor}
            options={[
              { value: "hide", label: "Hide" },
              { value: "auto", label: "Auto" },
            ]}
          />
        </PanelRow>
      </PanelControls>
      </ExamplePanel>
    </>
  );
}
