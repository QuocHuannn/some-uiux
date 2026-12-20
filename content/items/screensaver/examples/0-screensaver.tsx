"use client";

import { useState } from "react";
import { Screensaver } from "@/components/ui/some-uiux/screensaver/screensaver";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Screensaver";
export const flush = true;

const SPEEDS = { slow: 45, normal: 80, fast: 140 } as const;
const TINTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export default function ScreensaverExample() {
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("normal");
  const [bounces, setBounces] = useState(0);
  const [corners, setCorners] = useState(0);
  const tint = TINTS[bounces % TINTS.length];

  return (
    <>
      <div className="px-4 pb-10 pt-8 sm:px-8">
        <div className="mx-auto max-w-2xl">
          <Screensaver
            speed={SPEEDS[speed]}
            label="Away screen"
            controlsLabel="away screen"
            onBounce={(b) => {
              setBounces(b.count);
              if (b.corner) setCorners((c) => c + 1);
            }}
            className="h-60 rounded-xl border bg-muted/40 sm:h-72"
          >
            <div className="flex items-center gap-2.5 rounded-full border bg-card py-1.5 pl-1.5 pr-4 shadow-sm">
              <span aria-hidden="true" className="grid size-7 place-items-center rounded-full transition-colors duration-300" style={{ background: `color-mix(in oklab, ${tint} 22%, transparent)`, color: tint }}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="size-3.5">
                  <circle cx="8" cy="8" r="5.5" />
                  <path d="M8 5v3l2 1.5" />
                </svg>
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-[13px] font-medium text-foreground">Back at 2:30 pm</span>
                <span className="text-[12px] text-muted-foreground">Ines is in a workshop</span>
              </span>
            </div>
          </Screensaver>
          <p className="mt-3 text-[12.5px] tabular-nums text-muted-foreground">
            {bounces} {bounces === 1 ? "bounce" : "bounces"} · {corners} {corners === 1 ? "corner" : "corners"}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => setSpeed(v as keyof typeof SPEEDS)}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
