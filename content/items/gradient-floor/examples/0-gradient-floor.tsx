"use client";

import { useRef, useState } from "react";
import { GradientFloor, type GradientFloorHandle } from "@/components/ui/some-uiux/blocks/backgrounds/gradient-floor";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Gradient Floor";
export const flush = true;

const SPEED = { "1": 1, "2": 2, "0": 0 } as const;
const MASKS: BgMask[] = ["radial", "top", "bottom", "edges", "none"];
const FOCI: BgFocus[] = ["center", "band", "none"];
const COLOURS: { value: string | undefined; label: string; swatch: string }[] = [
  { value: undefined, label: "Default", swatch: "linear-gradient(135deg, #6366f1, #8b5cf6)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#f97316", label: "#F97316", swatch: "#f97316" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function GradientFloorExample() {
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [mask, setMask] = useState<BgMask>("none");
  const [focus, setFocus] = useState<BgFocus>("none");
  const [colour, setColour] = useState(0);
  const [paused, setPaused] = useState(false);
  const [height, setHeight] = useState<"0.4" | "0.6" | "0.9">("0.6");
  const floor = useRef<GradientFloorHandle>(null);
  const stage = (
    <GradientFloor speed={SPEED[speed]} mask={mask} focus={focus} color={COLOURS[colour].value} paused={paused} ref={floor} height={Number(height)} className="w-full bg-background">
      <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[26rem]">
        <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">A floor that answers back</h3>
        <p className="max-w-[46ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Each wave starts where you click.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button>Start a run</Button>
          <Button variant="secondary">
            Read the docs
          </Button>
        </div>
      </div>
    </GradientFloor>
  );

  return (
    <>
      <div onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); floor.current?.pulse((e.clientX - r.left) / r.width); }}>{stage}</div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={(v) => setSpeed(v as typeof speed)} options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "0", label: "Still" }]} />
          </PanelRow>
          <PanelRow label="Mask">
            <SegmentedControl aria-label="Mask" size="sm" value={mask} onValueChange={(v) => setMask(v as BgMask)} options={MASKS.map((m) => ({ value: m, label: cap(m) }))} />
          </PanelRow>
          <PanelRow label="Focus">
            <SegmentedControl aria-label="Focus" size="sm" value={focus} onValueChange={(v) => setFocus(v as BgFocus)} options={FOCI.map((f) => ({ value: f, label: cap(f) }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="group" aria-label="Colour" className="flex items-center gap-2.5">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={colour === i}
                  onClick={() => setColour(i)}
                  className={`grid size-6 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${colour === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Height">
            <SegmentedControl aria-label="Height" size="sm" value={height} onValueChange={(v) => setHeight(v as typeof height)} options={[{ value: "0.4", label: "Low" }, { value: "0.6", label: "Medium" }, { value: "0.9", label: "Tall" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
              Pause
            </Button>
          </div>
          <Button variant="secondary" size="sm" className="px-3" onClick={() => floor.current?.pulse(0.5)}>
            Send a wave
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
