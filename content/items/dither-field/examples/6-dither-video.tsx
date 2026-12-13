"use client";

import { useState } from "react";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const flush = true;
const RAMP_VARS = "[--dither-low:#ddd6fe] [--dither-mid:#8b5cf6] [--dither-high:#4c1d95] dark:[--dither-low:#2e1065] dark:[--dither-mid:#7c3aed] dark:[--dither-high:#ede9fe]";
const RAMP: [string, string, string] = ["var(--dither-low)", "var(--dither-mid)", "var(--dither-high)"];

export const title = "Dither video";

const SRC = "/demo/illustrations/lanterns.mp4";

export default function DitherVideoExample() {
  const [colour, setColour] = useState<"clip" | "ramp">("clip");
  const [cell, setCell] = useState("4");
  const [fps, setFps] = useState("30");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className={`relative h-[28rem] w-full overflow-hidden bg-black ${RAMP_VARS}`}>
        <DitherField src={SRC} color={colour === "ramp" ? RAMP : undefined} cell={Number(cell)} fps={Number(fps)} paused={paused} className="absolute inset-0" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Colour">
            <SegmentedControl aria-label="Colour" size="sm" value={colour} onValueChange={(v) => setColour(v as typeof colour)} options={[{ value: "clip", label: "Clip colours" }, { value: "ramp", label: "Violet ramp" }]} />
          </PanelRow>
          <PanelRow label="Cell">
            <SegmentedControl aria-label="Cell" size="sm" value={cell} onValueChange={(v) => setCell(v as string)} options={[3, 4, 6].map((v) => ({ value: String(v), label: v + " px" }))} />
          </PanelRow>
          <PanelRow label="Frame rate">
            <SegmentedControl aria-label="Frame rate" size="sm" value={fps} onValueChange={(v) => setFps(v as string)} options={[{ value: "30", label: "30 fps" }, { value: "12", label: "12 fps" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
