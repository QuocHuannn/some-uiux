"use client";

import { useState } from "react";
import { ExtrudedText } from "@/components/ui/some-uiux/extruded-text/extruded-text";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Extruded Text";
export const flush = true;

const DEPTHS = [
  { value: "8", label: "8" },
  { value: "12", label: "12" },
  { value: "16", label: "16" },
];
const LENGTHS = [
  { value: "0.12", label: "Short" },
  { value: "0.2", label: "Medium" },
  { value: "0.32", label: "Long" },
];
const ACCENTS = [
  { value: "none", label: "None", swatch: "transparent" },
  { value: "var(--chart-1)", label: "Chart 1", swatch: "var(--chart-1)" },
  { value: "var(--chart-4)", label: "Chart 4", swatch: "var(--chart-4)" },
];

export default function ExtrudedTextExample() {
  const [depth, setDepth] = useState("12");
  const [length, setLength] = useState("0.2");
  const [accent, setAccent] = useState(0);
  const [interactive, setInteractive] = useState(true);
  const [paused, setPaused] = useState(false);
  const pick = ACCENTS[accent]?.value ?? "none";

  return (
    <>
      <div className="grid min-h-[22rem] place-items-center px-6 py-16 sm:min-h-[26rem]">
        <div className="grid justify-items-center gap-5 text-center">
          <ExtrudedText
            as="h3"
            text="Press any key"
            depth={Number(depth)}
            length={Number(length)}
            accent={pick === "none" ? undefined : pick}
            interactive={interactive}
            paused={paused}
            className="max-w-[12ch] text-balance text-[44px] leading-[1.05] tracking-[-0.03em] sm:text-[76px]"
          />
          <p className="max-w-[40ch] text-pretty text-[14px] leading-relaxed text-muted-foreground">Move the pointer around the word to swing the light; press a letter to sink it like a keycap.</p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layers">
            <SegmentedControl aria-label="Layers" size="sm" value={depth} onValueChange={setDepth} options={DEPTHS} />
          </PanelRow>
          <PanelRow label="Length">
            <SegmentedControl aria-label="Length" size="sm" value={length} onValueChange={setLength} options={LENGTHS} />
          </PanelRow>
          <PanelRow label="Base">
            <div role="radiogroup" aria-label="Base colour" className="flex items-center gap-3.5 py-[3px] pl-1">
              {ACCENTS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  role="radio"
                  aria-checked={accent === i}
                  aria-label={c.label}
                  onClick={() => setAccent(i)}
                  className="size-5 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)] outline-offset-[3px] aria-checked:outline-2 aria-checked:outline-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  style={{ background: c.swatch }}
                />
              ))}
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" aria-pressed={interactive} className={interactive ? PRESSED : UNPRESSED} onClick={() => setInteractive((v) => !v)}>
            Follow the pointer
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((v) => !v)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
