"use client";

import { useState } from "react";
import { AsciiImage } from "@/components/ui/some-uiux/ascii-image/ascii-image";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "ASCII Image";
export const flush = true;

const PHOTOS = {
  portrait: { src: "/demo/team/ada-park.jpg", alt: "Portrait of Ada Park, smiling, in a dark sweater against a grey wall" },
  fox: { src: "/demo/marketing/template-studio-landing/fox.webp", alt: "A glazed ceramic fox sitting on a teal shelf" },
} as const;

export default function AsciiImageExample() {
  const [photo, setPhoto] = useState<keyof typeof PHOTOS>("portrait");
  const [charset, setCharset] = useState("ascii");
  const [size, setSize] = useState("10");
  const [color, setColor] = useState<"ink" | "source">("ink");
  const [replay, setReplay] = useState(0);
  const p = PHOTOS[photo];

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <AsciiImage key={replay} src={p.src} alt={p.alt} charset={charset} size={Number(size)} color={color} loading="eager" className="aspect-[4/5] w-full max-w-[320px] rounded-xl border border-border" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Photo">
            <SegmentedControl aria-label="Photo" size="sm" value={photo} onValueChange={(v) => setPhoto(v as typeof photo)} options={[{ value: "portrait", label: "Portrait" }, { value: "fox", label: "Fox" }]} />
          </PanelRow>
          <PanelRow label="Characters">
            <SegmentedControl aria-label="Characters" size="sm" value={charset} onValueChange={setCharset} options={[{ value: "ascii", label: "ASCII" }, { value: "blocks", label: "Blocks" }, { value: "braille", label: "Braille" }, { value: " ·•●", label: "Dots" }]} />
          </PanelRow>
          <PanelRow label="Cell">
            <SegmentedControl aria-label="Cell" size="sm" value={size} onValueChange={setSize} options={["6", "10", "16"].map((s) => ({ value: s, label: `${s}px` }))} />
          </PanelRow>
          <PanelRow label="Colour">
            <SegmentedControl aria-label="Colour" size="sm" value={color} onValueChange={(v) => setColor(v as typeof color)} options={[{ value: "ink", label: "Text colour" }, { value: "source", label: "Photo colours" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => setReplay((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
