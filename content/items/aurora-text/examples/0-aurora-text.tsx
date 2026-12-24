"use client";

import { useState } from "react";
import { AuroraText } from "@/components/ui/some-uiux/aurora-text/aurora-text";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Aurora Text";
export const flush = true;

const PALETTES: Record<string, string[] | undefined> = {
  aurora: undefined,
  theme: ["var(--su-brand, var(--chart-1))", "color-mix(in oklab, var(--chart-3) 55%, var(--foreground))", "color-mix(in oklab, var(--chart-5) 70%, var(--foreground))"],
  dusk: ["#c2410c", "#be185d", "#7c3aed"],
};

export default function AuroraTextExample() {
  const [palette, setPalette] = useState("aurora");
  const [motion, setMotion] = useState<"loop" | "hover" | "none">("loop");
  const [speed, setSpeed] = useState("10");
  const [glow, setGlow] = useState(true);

  return (
    <>
      <div className="flex min-h-[20rem] flex-col items-center justify-center gap-4 px-6 py-14 text-center">
        <h3 className="max-w-[16ch] text-balance text-[36px] leading-[1.08] font-semibold tracking-[-0.025em] text-foreground sm:text-[52px]">
          Agents that{" "}
          <AuroraText colors={PALETTES[palette]} motion={motion} speed={Number(speed)} glow={glow}>
            actually finish
          </AuroraText>
        </h3>
        <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Plan, run and check long tasks with a team of agents that report back when the work is done.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Colours">
            <SegmentedControl aria-label="Colours" size="sm" value={palette} onValueChange={setPalette} options={[{ value: "aurora", label: "Aurora" }, { value: "theme", label: "Theme tokens" }, { value: "dusk", label: "Dusk" }]} />
          </PanelRow>
          <PanelRow label="Motion">
            <SegmentedControl aria-label="Motion" size="sm" value={motion} onValueChange={(v) => setMotion(v as typeof motion)} options={[{ value: "loop", label: "Loop" }, { value: "hover", label: "Hover" }, { value: "none", label: "None" }]} />
          </PanelRow>
          <PanelRow label="Speed">
            <SegmentedControl aria-label="Speed" size="sm" value={speed} onValueChange={setSpeed} options={["5", "10", "18"].map((s) => ({ value: s, label: `${s}s` }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={glow} className={glow ? PRESSED : UNPRESSED} onClick={() => setGlow((g) => !g)}>
            Glow
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
