"use client";

import { useState } from "react";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const flush = true;

export const title = "Dither image";

const SRC = "/demo/illustrations/foliage-blur.jpg";

export default function DitherImageExample() {
  const [tone, setTone] = useState<"luma" | "channel">("luma");
  const [levels, setLevels] = useState("6");
  const [cell, setCell] = useState("3");
  const [blur, setBlur] = useState("1");
  return (
    <>
      <div className="relative h-[28rem] w-full overflow-hidden">
        <DitherField src={SRC} tone={tone} levels={Number(levels)} cell={Number(cell)} blur={Number(blur)} className="absolute inset-0" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as typeof tone)} options={[{ value: "luma", label: "Luma" }, { value: "channel", label: "Channel" }]} />
          </PanelRow>
          <PanelRow label="Levels">
            <SegmentedControl aria-label="Levels" size="sm" value={levels} onValueChange={(v) => setLevels(v as string)} options={[3, 4, 6, 8].map((v) => ({ value: String(v), label: String(v) }))} />
          </PanelRow>
          <PanelRow label="Cell">
            <SegmentedControl aria-label="Cell" size="sm" value={cell} onValueChange={(v) => setCell(v as string)} options={[2, 3, 4, 6].map((v) => ({ value: String(v), label: v + " px" }))} />
          </PanelRow>
          <PanelRow label="Blur">
            <SegmentedControl aria-label="Blur" size="sm" value={blur} onValueChange={(v) => setBlur(v as string)} options={[0, 1, 2].map((v) => ({ value: String(v), label: v + " px" }))} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
