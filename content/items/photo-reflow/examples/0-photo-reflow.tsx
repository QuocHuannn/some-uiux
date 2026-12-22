"use client";

import { PhotoReflow } from "@/components/ui/some-uiux/photo-reflow/photo-reflow";

export const title = "Photo Reflow";

const SIZE = { width: 1200, height: 800 };
const PHOTOS = [
  { id: "harbour", src: "/demo/workspace/harbour-morning.webp", alt: "Wooden boats moored along a stone quay", caption: "Saturday, 6:10. Low tide, nobody about yet.", ...SIZE, focus: [58, 60] as const },
  { id: "market", src: "/demo/workspace/market-stalls.webp", alt: "Vegetable stall at the street market", caption: "The market sets up on the church green until one.", ...SIZE, focus: [78, 60] as const },
  { id: "kitchen", src: "/demo/workspace/kitchen-table.webp", alt: "A bowl of pears and plums by a window", caption: "What we carried back from it.", ...SIZE, focus: [62, 62] as const },
  { id: "bridge", src: "/demo/workspace/bridge-dusk.webp", alt: "Stone bridge with its lamps lit at dusk", caption: "The old bridge, ten minutes on foot from the house.", ...SIZE, focus: [66, 45] as const },
  { id: "window", src: "/demo/workspace/window-light.webp", alt: "A desk in morning light", caption: "Sunday, and one last coffee before the train.", ...SIZE, focus: [55, 70] as const },
];

export default function PhotoReflowExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] py-2">
      <PhotoReflow label="A weekend by the harbour" photos={PHOTOS} />
    </div>
  );
}
