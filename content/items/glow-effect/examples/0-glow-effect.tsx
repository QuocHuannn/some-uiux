"use client";

import { useState } from "react";
import { GlowEffect, type GlowBlur, type GlowMode } from "@/components/ui/some-uiux/glow-effect/glow-effect";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glow Effect";
export const flush = true;

const Sparkle = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 2.5c.4 2.6 1.9 4.1 4.5 4.5-2.6.4-4.1 1.9-4.5 4.5-.4-2.6-1.9-4.1-4.5-4.5 2.6-.4 4.1-1.9 4.5-4.5Z" />
    <path d="M12.5 10.5c.15.9.6 1.35 1.5 1.5-.9.15-1.35.6-1.5 1.5-.15-.9-.6-1.35-1.5-1.5.9-.15 1.35-.6 1.5-1.5Z" />
  </svg>
);

export default function GlowEffectExample() {
  const [mode, setMode] = useState<GlowMode>("rotate");
  const [trigger, setTrigger] = useState<"always" | "hover">("always");
  const [blur, setBlur] = useState<GlowBlur>("medium");

  return (
    <>
      <div className="flex flex-col items-center px-6 py-20 text-center">
        <div className="relative isolate inline-flex rounded-[10px]">
          <GlowEffect mode={mode} trigger={trigger} blur={blur} />
          <Button size="lg" icon={<Sparkle />}>
            Generate a plan
          </Button>
        </div>
        <p className="mt-6 text-[13px] text-muted-foreground">{trigger === "hover" ? "Hover or focus the button to see the glow." : "Uses 1 of your 20 plans this month."}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl
              aria-label="Mode"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as GlowMode)}
              options={[
                { value: "rotate", label: "Rotate" },
                { value: "pulse", label: "Pulse" },
                { value: "breathe", label: "Breathe" },
                { value: "flow", label: "Flow" },
                { value: "static", label: "Static" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Trigger">
            <SegmentedControl
              aria-label="Trigger"
              size="sm"
              value={trigger}
              onValueChange={(v) => setTrigger(v as "always" | "hover")}
              options={[
                { value: "always", label: "Always" },
                { value: "hover", label: "On hover" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Blur">
            <SegmentedControl
              aria-label="Blur"
              size="sm"
              value={String(blur)}
              onValueChange={(v) => setBlur(v as GlowBlur)}
              options={[
                { value: "soft", label: "Soft" },
                { value: "medium", label: "Medium" },
                { value: "strong", label: "Strong" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
