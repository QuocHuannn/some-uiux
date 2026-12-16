"use client";

import { useState } from "react";
import { InfiniteMoodboard, type MoodboardPhoto } from "@/components/ui/some-uiux/infinite-moodboard/infinite-moodboard";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Infinite Moodboard";
export const flush = true;

const S = "/demo/marketing/template-studio-landing";
const W = "/demo/workspace";
const F = "/demo/frontdesk";

const REFERENCES: MoodboardPhoto[] = [
  { src: `${S}/ridges.webp`, alt: "Folded paper ridges in pink and violet light", width: 778, height: 1000 },
  { src: `${W}/bridge-dusk.webp`, alt: "A stone bridge with lamps over a dark river", width: 1200, height: 800 },
  { src: `${S}/fox.webp`, alt: "A glazed ceramic fox on a teal shelf", width: 1000, height: 1000 },
  { src: `${F}/trade-salon.webp`, alt: "A hair salon with a row of mirrors and chairs", width: 1200, height: 800 },
  { src: `${S}/marble.webp`, alt: "White marble with dark veins and a gold seam", width: 778, height: 1000 },
  { src: `${W}/market-stalls.webp`, alt: "Produce stalls under striped awnings", width: 1200, height: 800 },
  { src: `${S}/boat.webp`, alt: "A white paper boat on dark water", width: 1000, height: 737 },
  { src: "/demo/catalogue/drawer.webp", alt: "Rows of small wooden drawers with brass pulls", width: 1400, height: 933 },
  { src: `${S}/globe.webp`, alt: "A lighthouse figure inside a glass sphere", width: 778, height: 1000 },
  { src: `${W}/window-light.webp`, alt: "Morning light on a desk by a tall window", width: 1200, height: 800 },
  { src: `${S}/greenhouse.webp`, alt: "A lit glasshouse on a misty hill", width: 1000, height: 650 },
  { src: `${F}/bench-phone.webp`, alt: "A phone resting on a workbench with tools", width: 1600, height: 1067 },
  { src: `${S}/desert.webp`, alt: "A sculpted sand dune lit warm from the side", width: 801, height: 1000 },
  { src: `${W}/harbour-morning.webp`, alt: "Fishing boats along a harbour wall at sunrise", width: 1200, height: 800 },
  { src: "/demo/illustrations/foliage-blur.jpg", alt: "Green foliage blurred by a fast pan", width: 800, height: 1000 },
  { src: `${W}/launch-cover.webp`, alt: "Folds of violet and pink silk", width: 1200, height: 800 },
  { src: `${S}/prism.webp`, alt: "A prism splitting light into a rainbow", width: 1344, height: 768 },
  { src: `${W}/kitchen-table.webp`, alt: "Coffee and a laptop on a kitchen table", width: 1200, height: 800 },
  { src: `${S}/room.webp`, alt: "An empty white studio with a stool and a softbox", width: 1344, height: 768 },
  { src: "/demo/marketing/template-meeting-notes-landing/night.webp", alt: "A glass meeting room lit at night", width: 1344, height: 768 },
  { src: `${W}/notebook-flatlay.webp`, alt: "A notebook, pen and phone on linen", width: 1200, height: 800 },
  { src: `${F}/trade-dental.webp`, alt: "A bright dental surgery with a reclining chair", width: 1200, height: 800 },
];

export default function InfiniteMoodboardExample() {
  const [open, setOpen] = useState<MoodboardPhoto | null>(null);
  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <InfiniteMoodboard photos={REFERENCES} label="Set design references" onOpenChange={setOpen} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open">
            <span className="text-[13px] text-muted-foreground">{open ? open.alt : "None"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
