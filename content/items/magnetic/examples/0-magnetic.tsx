"use client";

import { useState } from "react";
import { Magnetic } from "@/components/ui/some-uiux/magnetic/magnetic";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Magnetic";
export const flush = true;

const STRENGTHS = { subtle: 0.18, default: 0.3, strong: 0.5 } as const;
const RANGES = { near: 24, default: 48, far: 96 } as const;
type Strength = keyof typeof STRENGTHS;
type Range = keyof typeof RANGES;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ACTIONS = [
  { label: "Like", d: "M8 13.5S2.5 10.4 2.5 6.6A2.9 2.9 0 0 1 8 5.1a2.9 2.9 0 0 1 5.5 1.5C13.5 10.4 8 13.5 8 13.5Z" },
  { label: "Comment", d: "M2.5 7.6c0-2.6 2.5-4.6 5.5-4.6s5.5 2 5.5 4.6-2.5 4.6-5.5 4.6c-.7 0-1.4-.1-2-.3L3 13l.8-2.4c-.8-.8-1.3-1.9-1.3-3Z" },
  { label: "Share", d: "M8 2.5v8M5 5.5l3-3 3 3M3.5 9v4h9V9" },
  { label: "Save", d: "M4.5 2.5h7v11L8 11l-3.5 2.5z" },
];
const Arrow = () => <Icon d="M3 8h10M9 4l4 4-4 4" />;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function MagneticExample() {
  const [strength, setStrength] = useState<Strength>("default");
  const [range, setRange] = useState<Range>("default");
  const [on, setOn] = useState(true);
  const pull = { strength: STRENGTHS[strength], range: RANGES[range], disabled: !on };

  return (
    <>
      <div className="flex flex-col items-center gap-10 px-6 py-16 text-center">
        <div>
          <h3 className="text-[19px] font-semibold tracking-tight">Ship your first agent this week</h3>
          <p className="mt-1.5 text-[13.5px] text-muted-foreground">Bring the pointer close to a button.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Magnetic {...pull}>
              <Button size="lg" iconRight={<Arrow />}>
                Get started
              </Button>
            </Magnetic>
            <Magnetic {...pull}>
              <Button size="lg" variant="secondary">
                Book a demo
              </Button>
            </Magnetic>
          </div>
        </div>
        <div role="group" aria-label="Post actions" className="flex gap-2 rounded-full border bg-card p-1.5">
          {ACTIONS.map((a) => (
            <Magnetic key={a.label} {...pull}>
              <Button variant="ghost" size="md" aria-label={a.label} icon={<Icon d={a.d} />} className="rounded-full" />
            </Magnetic>
          ))}
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Strength">
            <SegmentedControl
              aria-label="Strength"
              size="sm"
              value={strength}
              onValueChange={(v) => setStrength(v as Strength)}
              options={[
                { value: "subtle", label: "Subtle" },
                { value: "default", label: "Default" },
                { value: "strong", label: "Strong" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Reach">
            <SegmentedControl
              aria-label="Reach"
              size="sm"
              value={range}
              onValueChange={(v) => setRange(v as Range)}
              options={[
                { value: "near", label: "24px" },
                { value: "default", label: "48px" },
                { value: "far", label: "96px" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={() => setOn(!on)}>
            Pull
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
