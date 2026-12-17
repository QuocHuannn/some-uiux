"use client";

import { useState } from "react";
import { ImageTrail, type TrailImage } from "@/components/ui/some-uiux/image-trail/image-trail";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Image Trail";
export const flush = true;

const S = "/demo/marketing/template-studio-landing";
const W = "/demo/workspace";

const WORK: TrailImage[] = [
  { src: `${S}/fox.webp`, alt: "A glazed ceramic fox on a teal shelf" },
  { src: `${S}/ridges.webp`, alt: "Folded paper ridges in pink and violet light" },
  { src: `${W}/window-light.webp`, alt: "A desk with a laptop by a tall window" },
  { src: `${S}/boat.webp`, alt: "A white paper boat on dark water" },
  { src: `${S}/desert.webp`, alt: "A sculpted sand dune lit warm from the side" },
  { src: `${S}/prism-800.webp`, alt: "A prism splitting light into a rainbow on a white floor" },
  { src: `${S}/marble.webp`, alt: "White marble with dark veins and a gold seam" },
  { src: `${W}/market-stalls.webp`, alt: "Produce stalls under striped awnings" },
  { src: `${S}/globe.webp`, alt: "A lighthouse figure inside a glass sphere" },
  { src: `${S}/greenhouse.webp`, alt: "A lit glasshouse on a misty hill at dusk" },
  { src: `${S}/room-800.webp`, alt: "An empty white studio with a stool and a softbox" },
  { src: `${W}/harbour-morning.webp`, alt: "Fishing boats along a harbour wall at sunrise" },
];

const SPACING = { "55": 55, "80": 80, "130": 130 } as const;
const SIZE = { "120": 120, "150": 150, "190": 190 } as const;

export default function ImageTrailExample() {
  const [spacing, setSpacing] = useState<keyof typeof SPACING>("80");
  const [size, setSize] = useState<keyof typeof SIZE>("150");
  const [off, setOff] = useState(false);
  return (
    <>
      <ImageTrail images={WORK} spacing={SPACING[spacing]} size={SIZE[size]} disabled={off} intro className="h-[22rem] w-full bg-background sm:h-[26rem]">
        {/* A halo in the background colour keeps the copy readable while photos pass under it. */}
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center [&>:not(button)]:[text-shadow:0_0_14px_var(--background),0_0_4px_var(--background)]">
          <p className="text-[12.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Set builds &amp; small objects</p>
          <h3 className="max-w-[16ch] text-balance text-[30px] leading-[1.05] font-semibold tracking-[-0.025em] sm:text-[44px]">Things we made this year</h3>
          <p className="max-w-[38ch] text-pretty text-[14.5px] leading-relaxed text-muted-foreground">Sweep the pointer across the page, or drag a finger sideways, to leaf through the work.</p>
          <Button className="mt-2">Visit the studio</Button>
        </div>
      </ImageTrail>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Spacing">
            <SegmentedControl aria-label="Spacing" size="sm" value={spacing} onValueChange={(v) => setSpacing(v as typeof spacing)} options={[{ value: "55", label: "55px" }, { value: "80", label: "80px" }, { value: "130", label: "130px" }]} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as typeof size)} options={[{ value: "120", label: "120px" }, { value: "150", label: "150px" }, { value: "190", label: "190px" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={off} className={off ? PRESSED : UNPRESSED} onClick={() => setOff((v) => !v)}>
            Disabled
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
