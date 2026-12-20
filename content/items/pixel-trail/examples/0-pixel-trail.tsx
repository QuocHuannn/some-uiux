"use client";

import { useState } from "react";
import { PixelTrail } from "@/components/ui/some-uiux/blocks/backgrounds/pixel-trail";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Pixel Trail";
export const flush = true;

const SIZES = { fine: 14, medium: 24, coarse: 40 } as const;
const COLOURS: { value: string; label: string; swatch: string }[] = [
  { value: "primary", label: "Primary", swatch: "var(--primary)" },
  { value: "foreground", label: "Foreground", swatch: "var(--foreground)" },
  { value: "chart-2", label: "Chart 2", swatch: "var(--chart-2)" },
];

export default function PixelTrailExample() {
  const [size, setSize] = useState<keyof typeof SIZES>("medium");
  const [shape, setShape] = useState<"square" | "round">("square");
  const [colour, setColour] = useState(0);
  const [grid, setGrid] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <>
      <PixelTrail size={SIZES[size]} shape={shape} color={COLOURS[colour].value} grid={grid} paused={paused} mask="edges" focus="center" className="w-full bg-background">
        <div className="flex min-h-[22rem] flex-col items-center justify-center gap-3 px-6 py-14 text-center sm:min-h-[26rem]">
          <p className="text-[12.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Sketch night, Thursdays</p>
          <h3 className="max-w-[18ch] text-balance text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[36px]">Draw something, then let it go</h3>
          <p className="max-w-[44ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Move the pointer, or drag a finger, across the field. Each mark fades in under a second.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button>Save a seat</Button>
            <Button variant="secondary">See past nights</Button>
          </div>
        </div>
      </PixelTrail>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pixel">
            <SegmentedControl
              aria-label="Pixel size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as keyof typeof SIZES)}
              options={[
                { value: "fine", label: "Fine" },
                { value: "medium", label: "Medium" },
                { value: "coarse", label: "Coarse" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as "square" | "round")}
              options={[
                { value: "square", label: "Square" },
                { value: "round", label: "Round" },
              ]}
            />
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
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={grid} className={grid ? PRESSED : UNPRESSED} onClick={() => setGrid((g) => !g)}>
            Grid
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
