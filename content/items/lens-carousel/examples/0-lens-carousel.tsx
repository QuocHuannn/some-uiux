"use client";

import { useState } from "react";
import { LensCarousel, type LensSlide } from "@/components/ui/some-uiux/lens-carousel/lens-carousel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Lens Carousel";
export const flush = true;

// A short photo essay from the kit's own demo pictures.
const SLIDES: LensSlide[] = [
  { src: "/demo/workspace/harbour-morning.webp", alt: "Wooden sailing boats moored along a stone quay at sunrise", title: "Low tide, first light", caption: "The old quay" },
  { src: "/demo/workspace/market-stalls.webp", alt: "Shoppers walking between striped market stalls full of vegetables", title: "Saturday stalls", caption: "Market square" },
  { src: "/demo/workspace/kitchen-table.webp", alt: "A bowl of fruit on a worn wooden kitchen table by a window", title: "Back for lunch", caption: "The farmhouse kitchen" },
  { src: "/demo/workspace/bridge-dusk.webp", alt: "A stone bridge with lit lamps reflected in a river at dusk", title: "Walking home", caption: "The five-arch bridge" },
  { src: "/demo/workspace/window-light.webp", alt: "A laptop and a mug on a desk in front of tall bright windows", title: "Writing it up", caption: "The study" },
  { src: "/demo/workspace/notebook-flatlay.webp", alt: "An open blank notebook and a pen on a linen cloth", title: "Tomorrow's page", caption: "Field notebook" },
];

const LOOKS = {
  off: { rim: 0, bend: 0, swell: 0, blur: 0, fringe: 0 },
  soft: { rim: 0.2, bend: 0.35, swell: 0.2, blur: 6, fringe: 3 },
  thick: { rim: 0.24, bend: 0.7, swell: 0.45, blur: 14, fringe: 9 },
} as const;

export default function LensCarouselExample() {
  const [look, setLook] = useState<keyof typeof LOOKS | "default">("default");
  const [autoplay, setAutoplay] = useState("off");
  const glass = look === "default" ? {} : LOOKS[look];
  return (
    <>
      <div className="px-3 py-8 sm:px-6">
        <LensCarousel slides={SLIDES} label="A day in the harbour town" autoplay={autoplay === "on"} {...glass} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Glass">
            <SegmentedControl
              aria-label="Glass"
              size="sm"
              value={look}
              onValueChange={(v) => setLook(v as keyof typeof LOOKS | "default")}
              options={[
                { value: "off", label: "Flat" },
                { value: "soft", label: "Soft" },
                { value: "default", label: "Default" },
                { value: "thick", label: "Thick" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Autoplay">
            <SegmentedControl
              aria-label="Autoplay"
              size="sm"
              value={autoplay}
              onValueChange={setAutoplay}
              options={[
                { value: "off", label: "Off" },
                { value: "on", label: "Every 4s" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
