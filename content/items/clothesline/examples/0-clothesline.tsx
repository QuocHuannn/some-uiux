"use client";

import { useState } from "react";
import { Clothesline, type HungPhoto } from "@/components/ui/some-uiux/clothesline/clothesline";
import { Lightbox } from "@/components/ui/some-uiux/lightbox/lightbox";

export const title = "Clothesline";

const PHOTOS: HungPhoto[] = [
  { id: "harbour", src: "/demo/workspace/harbour-morning.webp", alt: "Wooden boats moored along a stone quay", width: 1200, height: 800, caption: "First morning" },
  { id: "attic", src: "/demo/rooms/attic.webp", alt: "Bed under a sloping ceiling with a round window and the sea behind it", width: 900, height: 1350, caption: "Our room" },
  { id: "market", src: "/demo/workspace/market-stalls.webp", alt: "Vegetable stall at the street market", width: 1200, height: 800, caption: "Too many plums" },
  { id: "bread", src: "/demo/workshops/bread.webp", alt: "Three floured loaves on a bench", width: 900, height: 1350, caption: "Mine is the flat one" },
  { id: "bridge", src: "/demo/workspace/bridge-dusk.webp", alt: "Stone bridge with its lamps lit at dusk", width: 1200, height: 800, caption: "Walk back, 21:40" },
  { id: "garden", src: "/demo/rooms/garden.webp", alt: "Brass bed beside open doors to a wet garden", width: 900, height: 1350, caption: "Rained, did not mind" },
  { id: "kitchen", src: "/demo/workspace/kitchen-table.webp", alt: "A bowl of pears and plums by a window", width: 1200, height: 800, caption: "Last breakfast" },
];
const LARGE = PHOTOS.map(({ id, src, alt, width, height, caption }) => ({ id, src, alt, width, height, caption }));

export default function ClotheslineExample() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="mx-auto w-full max-w-[980px]">
      <Clothesline label="Four days by the harbour" photos={PHOTOS} onSelect={(_, i) => setOpen(i)} />
      <Lightbox images={LARGE} index={open} onIndexChange={setOpen} />
    </div>
  );
}
