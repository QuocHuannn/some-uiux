"use client";

import { useState } from "react";
import { HalftoneBackground } from "@/components/ui/some-uiux/halftone-background/halftone-background";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Halftone Background";
export const flush = true;

const SUBJECTS = {
  sphere: undefined,
  photo: "/demo/marketing/template-studio-landing/fox.webp",
} as const;
const CELLS = { fine: 6, default: 9, coarse: 14 } as const;
const COLOURS = [
  { value: "foreground", label: "Foreground", swatch: "var(--foreground)" },
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "chart-1", label: "Chart 1", swatch: "var(--chart-1)" },
];

export default function HalftoneBackgroundExample() {
  const [subject, setSubject] = useState<keyof typeof SUBJECTS>("sphere");
  const [cell, setCell] = useState<keyof typeof CELLS>("default");
  const [angle, setAngle] = useState("45");
  const [colour, setColour] = useState(0);
  const [loupe, setLoupe] = useState(true);

  return (
    <>
      <HalftoneBackground
        src={SUBJECTS[subject]}
        cell={CELLS[cell]}
        angle={Number(angle)}
        color={COLOURS[colour].value}
        loupe={loupe}
        className="@container w-full bg-background"
      >
        <div className="flex min-h-[30rem] w-full flex-col items-center justify-end gap-3 px-6 pb-12 text-center @3xl:min-h-[32rem] @3xl:items-start @3xl:justify-center @3xl:pb-0 @3xl:pl-16 @3xl:text-left">
          <h3 className="max-w-[16ch] text-balance text-[30px] leading-[1.1] font-semibold tracking-[-0.02em] @3xl:text-[44px]">Printed in dots</h3>
          <p className="max-w-[40ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Any picture as a halftone screen. Move over it, or drag a finger across it, to look closer through the loupe.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 @3xl:justify-start">
            <Button>Start printing</Button>
            <Button variant="secondary">See the press</Button>
          </div>
        </div>
      </HalftoneBackground>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Subject">
            <SegmentedControl aria-label="Subject" size="sm" value={subject} onValueChange={(v) => setSubject(v as typeof subject)} options={[{ value: "sphere", label: "Sphere" }, { value: "photo", label: "Photo" }]} />
          </PanelRow>
          <PanelRow label="Cell">
            <SegmentedControl aria-label="Cell" size="sm" value={cell} onValueChange={(v) => setCell(v as typeof cell)} options={[{ value: "fine", label: "Fine" }, { value: "default", label: "Default" }, { value: "coarse", label: "Coarse" }]} />
          </PanelRow>
          <PanelRow label="Angle">
            <SegmentedControl aria-label="Angle" size="sm" value={angle} onValueChange={setAngle} options={["45", "15", "0"].map((a) => ({ value: a, label: `${a}°` }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <div role="radiogroup" aria-label="Colour" className="flex items-center gap-3.5 py-[3px] pl-1">
              {COLOURS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  role="radio"
                  aria-checked={colour === i}
                  aria-label={c.label}
                  onClick={() => setColour(i)}
                  className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={loupe} className={loupe ? PRESSED : UNPRESSED} onClick={() => setLoupe((l) => !l)}>
            Loupe
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
