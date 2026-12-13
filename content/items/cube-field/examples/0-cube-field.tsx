"use client";

import { useState, type ReactNode } from "react";
import { CubeField } from "@/components/ui/some-uiux/blocks/backgrounds/cube-field";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Cube Field";
export const flush = true;

const DENSITY = ["low", "medium", "high"] as const;
const SPEED = { "1": 1, "2": 2, "0": 0 } as const;
const MASKS: BgMask[] = ["radial", "top", "bottom", "edges", "none"];
const FOCI: BgFocus[] = ["center", "band", "none"];
const COLOURS: { value: string | undefined; label: string; swatch: string }[] = [
  { value: undefined, label: "Default", swatch: "oklch(0.68 0.16 255)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "#f97316", label: "#F97316", swatch: "#f97316" },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function Pill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-baseline gap-[0.12em] rounded-[0.3em] border bg-card px-[0.3em] py-[0.02em] align-baseline leading-none text-foreground">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[0.8em] translate-y-[0.06em]">
        {icon}
      </svg>
      {children}
    </span>
  );
}

export default function CubeFieldExample() {
  const [density, setDensity] = useState<(typeof DENSITY)[number]>("medium");
  const [speed, setSpeed] = useState<keyof typeof SPEED>("1");
  const [mask, setMask] = useState<BgMask>("radial");
  const [focus, setFocus] = useState<BgFocus>("center");
  const [colour, setColour] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<"isometric" | "perspective">("isometric");
  const [wave, setWave] = useState(true);
  const [clear, setClear] = useState(true);
  const stage = (
    <CubeField density={density} speed={SPEED[speed]} mask={mask} focus={focus} color={COLOURS[colour].value} paused={paused} mode={mode} wave={wave} clear={clear} className="w-full">
      <div className="flex min-h-[22rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:min-h-[30rem]">
        <h3 className="max-w-[30ch] text-balance text-[28px] leading-[1.36] font-semibold tracking-[-0.025em] sm:text-[40px] lg:text-[46px]">
          <span className="whitespace-nowrap">Agents that</span>{" "}
          <span className="whitespace-nowrap">
            <Pill icon={<path d="M3 5h10M3 8h7M3 11h5" />}>plan</Pill>
            <span className="-ml-[0.14em]">,</span>
          </span>{" "}
          <span className="whitespace-nowrap">
            <Pill icon={<path d="M9 2L4 9h4l-1 5 5-7H8z" />}>call tools</Pill>
          </span>{" "}
          <span className="whitespace-nowrap">
            and <Pill icon={<path d="M3.5 8.5l3 3 6-7" />}>report back</Pill>
          </span>
        </h3>
        <p className="mt-2 max-w-[340px] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Hand off the busywork and step in only when it matters.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button>Start a run</Button>
          <Button variant="secondary">
            Read the docs
          </Button>
        </div>
      </div>
    </CubeField>
  );

  return (
    <>
      {stage}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={(v) => setMode(v as typeof mode)} options={[{ value: "isometric", label: "Isometric" }, { value: "perspective", label: "Perspective" }]} />
          </PanelRow>
          <PanelRow label="Density">
            <SegmentedControl aria-label="Density" size="sm" value={density} onValueChange={(v) => setDensity(v as typeof density)} options={DENSITY.map((d) => ({ value: d, label: cap(d) }))} />
          </PanelRow>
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
            <div role="group" aria-label="Colour" className="-my-0.5 flex items-center gap-1.5">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={colour === i}
                  onClick={() => setColour(i)}
                  className={`grid size-7 place-items-center rounded-full transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${colour === i ? "shadow-[0_0_0_2px_var(--foreground)]" : "hover:shadow-[0_0_0_1px_var(--border)]"}`}
                >
                  <span aria-hidden="true" className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]" style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" aria-pressed={paused} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
              Pause
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={wave} className={`px-2.5 ${wave ? PRESSED : ""}`} onClick={() => setWave((p) => !p)}>
              Wave
            </Button>
            <Button variant="secondary" size="sm" aria-pressed={clear} className={`px-2.5 ${clear ? PRESSED : ""}`} onClick={() => setClear((p) => !p)} icon={clear ? <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg> : undefined}>
              Keep text clear
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
