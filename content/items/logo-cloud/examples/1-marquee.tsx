"use client";

import { useState } from "react";
import { LogoMark } from "@/components/ui/some-uiux/blocks/marketing/logo-cloud";
import { Marquee, type MarqueeSpeed } from "@/components/ui/some-uiux/marquee/marquee";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { cn } from "@/lib/some-uiux/utils";
import { LOGOS } from "./logos";

export const title = "Marquee";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function LogoMarqueeExample() {
  const [speed, setSpeed] = useState<MarqueeSpeed>("slow");
  const [layout, setLayout] = useState<"stacked" | "split">("stacked");
  const [description, setDescription] = useState(false);
  const split = layout === "split";
  return (
    <>
      <section aria-label="Imports from 40+ apps" className={cn("mx-auto w-full max-w-6xl px-4 py-16 sm:px-6", split && "lg:grid lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:items-center lg:gap-10")}>
        <div className={cn("mb-6 text-center", split && "lg:mb-0 lg:text-left")}>
          <p className="text-[14px] text-muted-foreground">Imports from 40+ apps</p>
          {description && <p className="mt-2 text-pretty text-[15px] leading-relaxed text-foreground">Bring your data in from the tools your team already uses.</p>}
        </div>
        <Marquee speed={speed} gap={24} label="Logos" controlsLabel="logo animation" list>
          {LOGOS.map((l) => (
            <LogoMark key={l.name} logo={l} />
          ))}
        </Marquee>
      </section>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={(v) => setSpeed(v as MarqueeSpeed)} options={[{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }]} />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl aria-label="Layout" size="sm" value={layout} onValueChange={(v) => setLayout(v as "stacked" | "split")} options={[{ value: "stacked", label: "Stacked" }, { value: "split", label: "Split" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={description} icon={description ? <Check /> : undefined} className={description ? PRESSED : UNPRESSED} onClick={() => setDescription((d) => !d)}>
            Description
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
