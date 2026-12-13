"use client";

import { useState } from "react";
import { ConfettiButton, type ConfettiOptions, type ConfettiShape } from "@/components/ui/some-uiux/confetti/confetti";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Confetti";
export const flush = true;

const SHAPES: Record<string, ConfettiShape[]> = {
  paper: ["square", "strip"],
  dots: ["circle"],
  mixed: ["square", "strip", "circle"],
};
const SPREADS: Record<string, Pick<ConfettiOptions, "spread" | "count" | "velocity">> = {
  narrow: { spread: 45, count: 70, velocity: 36 },
  wide: { spread: 100, count: 110, velocity: 30 },
  full: { spread: 360, count: 140, velocity: 22 },
};

const Party = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 13.5 5.8 4.8l5.4 5.4-8.7 3.3Z" />
    <path d="M9 2.5c.3 1-.1 1.9-1 2.4M13.5 7c-1-.3-1.9.1-2.4 1M11.5 2v1M14 4.5h-1M12.8 3.2l-.7.7" />
  </svg>
);

export default function ConfettiExample() {
  const [shapes, setShapes] = useState("paper");
  const [spread, setSpread] = useState("wide");

  return (
    <>
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <span className="grid size-10 place-items-center rounded-full border bg-card text-muted-foreground [&_svg]:size-[18px]">
          <Party />
        </span>
        <h3 className="mt-4 text-[17px] font-semibold tracking-tight">Your workspace is ready</h3>
        <p className="mt-1.5 max-w-[320px] text-[13.5px] leading-relaxed text-muted-foreground">Three agents are connected and your first run is scheduled for 9:00 tomorrow.</p>
        <ConfettiButton className="mt-5" options={{ ...SPREADS[spread], shapes: SHAPES[shapes] }}>
          Celebrate
        </ConfettiButton>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shapes">
            <SegmentedControl
              aria-label="Shapes"
              size="sm"
              value={shapes}
              onValueChange={setShapes}
              options={[
                { value: "paper", label: "Paper" },
                { value: "dots", label: "Dots" },
                { value: "mixed", label: "Mixed" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Spread">
            <SegmentedControl
              aria-label="Spread"
              size="sm"
              value={spread}
              onValueChange={setSpread}
              options={[
                { value: "narrow", label: "Narrow" },
                { value: "wide", label: "Wide" },
                { value: "full", label: "All round" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
