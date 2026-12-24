"use client";

import { useState } from "react";
import { InkFluid } from "@/components/ui/some-uiux/blocks/backgrounds/ink-fluid";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Ink Fluid";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const SPEED = { "1": 1, "0.5": 0.5, "0": 0 } as const;
const FORCE = { "0.3": 0.3, "0.6": 0.6, "1": 1 } as const;
const TINTS: { value: string; label: string; swatch: string }[] = [
  { value: "var(--su-brand, var(--chart-1))", label: "Default", swatch: "var(--su-brand, var(--chart-1))" },
  { value: "chart-4", label: "Chart 4", swatch: "var(--chart-4)" },
  { value: "#0ea5e9", label: "#0EA5E9", swatch: "#0ea5e9" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function InkFluidExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [force, setForce] = useState<keyof typeof FORCE>("0.6");
  const [tint, setTint] = useState(0);
  const [ambient, setAmbient] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <InkFluid density={density} speed={SPEED[speed]} force={FORCE[force]} tint={TINTS[tint].value} ambient={ambient} paused={paused} className="w-full bg-background">
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
          <p className="text-[12.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Quiet hours</p>
          <h3 className="max-w-[17ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[38px]">Notifications are resting until 8:00</h3>
          <p className="max-w-[42ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Nothing needs you right now. Stir the water while you wait, or let it drift.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>End quiet hours</Button>
            <Button variant="ghost">Edit schedule</Button>
          </div>
        </div>
      </InkFluid>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={(v) => setSpeed(v as typeof speed)} options={[{ value: "1", label: "1×" }, { value: "0.5", label: "0.5×" }, { value: "0", label: "Still" }]} />
          </PanelRow>
          <PanelRow label="Force">
            <SegmentedControl aria-label="Force" size="sm" value={force} onValueChange={(v) => setForce(v as typeof force)} options={[{ value: "0.3", label: "Gentle" }, { value: "0.6", label: "Medium" }, { value: "1", label: "Strong" }]} />
          </PanelRow>
          <PanelRow label="Tint">
            <div role="group" aria-label="Tint" className="flex items-center gap-2.5">
              {TINTS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={tint === i}
                  onClick={() => setTint(i)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${tint === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={ambient} className={ambient ? PRESSED : UNPRESSED} onClick={() => setAmbient((a) => !a)}>
            Ambient stir
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
