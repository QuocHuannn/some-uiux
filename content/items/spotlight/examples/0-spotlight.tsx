"use client";

import { useState } from "react";
import { Spotlight } from "@/components/ui/some-uiux/spotlight/spotlight";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Spotlight";
export const flush = true;

const SIZES = { small: 200, medium: 320, large: 480 } as const;
type Size = keyof typeof SIZES;
const COLOURS = {
  accent: undefined,
  neutral: "color-mix(in oklab, var(--foreground) 9%, transparent)",
  warm: "color-mix(in oklab, #f59e0b 22%, transparent)",
} as const;
type Colour = keyof typeof COLOURS;

const TILES = [
  { k: "Runs", v: "1,284" },
  { k: "Approved", v: "97%" },
  { k: "Median run", v: "3m 12s" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function SpotlightExample() {
  const [size, setSize] = useState<Size>("medium");
  const [colour, setColour] = useState<Colour>("accent");
  const [follow, setFollow] = useState("smooth");
  const [on, setOn] = useState(true);
  const props = { size: SIZES[size], color: COLOURS[colour], follow: follow === "smooth" ? 0.2 : 1, disabled: !on };

  return (
    <>
      <div className="flex flex-col gap-3 px-4 py-12 sm:px-8">
        <section className="relative overflow-hidden rounded-2xl border bg-card px-6 py-10 text-center sm:px-10">
          <Spotlight {...props} />
          <p className="text-[12.5px] font-medium text-muted-foreground">New in 2.4</p>
          <h3 className="mx-auto mt-2 max-w-[420px] text-[22px] leading-[1.25] font-semibold tracking-tight text-balance">Agents that wait for a yes before they act</h3>
          <p className="mx-auto mt-2 max-w-[400px] text-[13.5px] leading-relaxed text-muted-foreground">Mark any tool as risky and the run pauses there until someone on your team approves it.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button size="sm">Try approvals</Button>
            <Button size="sm" variant="secondary">
              Read the docs
            </Button>
          </div>
        </section>
        <div className="grid grid-cols-3 gap-3">
          {TILES.map((t) => (
            <div key={t.k} className="relative rounded-xl border bg-card px-4 py-3">
              <Spotlight {...props} size={Math.round(props.size * 0.6)} />
              <p className="truncate text-[12px] text-muted-foreground">{t.k}</p>
              <p className="mt-0.5 text-[17px] font-semibold tabular-nums tracking-tight">{t.v}</p>
            </div>
          ))}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as Size)}
              options={[
                { value: "small", label: "Small" },
                { value: "medium", label: "Medium" },
                { value: "large", label: "Large" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Colour">
            <SegmentedControl
              aria-label="Colour"
              size="sm"
              value={colour}
              onValueChange={(v) => setColour(v as Colour)}
              options={[
                { value: "accent", label: "Accent" },
                { value: "neutral", label: "Neutral" },
                { value: "warm", label: "Warm" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Follow">
            <SegmentedControl
              aria-label="Follow"
              size="sm"
              value={follow}
              onValueChange={setFollow}
              options={[
                { value: "smooth", label: "Smooth" },
                { value: "exact", label: "Exact" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={() => setOn(!on)}>
            Light
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
