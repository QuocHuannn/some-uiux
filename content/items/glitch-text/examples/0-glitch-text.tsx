"use client";

import { useState } from "react";
import { GlitchText, type GlitchIntensity } from "@/components/ui/some-uiux/glitch-text/glitch-text";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glitch text";
export const flush = true;

export default function GlitchTextExample() {
  const [intensity, setIntensity] = useState<GlitchIntensity>("medium");
  const [trigger, setTrigger] = useState<"loop" | "hover">("loop");
  const [scanlines, setScanlines] = useState(true);
  const [glow, setGlow] = useState(true);
  return (
    <>
      <div className="grid place-items-center gap-3 px-4 py-14 text-center sm:py-20">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">Channel 07 · weak signal</p>
        <GlitchText
          as="h3"
          text="OFF THE GRID"
          intensity={intensity}
          trigger={trigger}
          scanlines={scanlines}
          glow={glow}
          className="font-mono text-[clamp(2.25rem,10vw,4.5rem)] font-bold leading-none tracking-tight"
        />
        <p className="max-w-xs text-[13px] text-muted-foreground">{trigger === "hover" ? "Point at the title to wake the signal up." : "The loop pauses while it is offscreen."}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Intensity">
            <SegmentedControl
              aria-label="Intensity"
              size="sm"
              value={intensity}
              onValueChange={(v) => setIntensity(v as GlitchIntensity)}
              options={[
                { value: "low", label: "Low" },
                { value: "medium", label: "Medium" },
                { value: "high", label: "High" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Trigger">
            <SegmentedControl
              aria-label="Trigger"
              size="sm"
              value={trigger}
              onValueChange={(v) => setTrigger(v as "loop" | "hover")}
              options={[
                { value: "loop", label: "Loop" },
                { value: "hover", label: "Hover" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Layers">
            <Switch checked={scanlines} onCheckedChange={setScanlines} label="Scanlines" />
            <Switch checked={glow} onCheckedChange={setGlow} label="Glow" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
