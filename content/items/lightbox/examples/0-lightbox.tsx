"use client";

import { LightboxGallery, type LightboxImage } from "@/components/ui/some-uiux/lightbox/lightbox";

export const title = "Lightbox";

const IMAGES: LightboxImage[] = [
  { id: "harbour", src: "/demo/workspace/harbour-morning.webp", alt: "Fishing boats in a harbour at sunrise", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 41872", downloadUrl: "/demo/workspace/harbour-morning.webp" },
  { id: "market", src: "/demo/workspace/market-stalls.webp", alt: "Market stalls with fruit under striped awnings", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 90213", downloadUrl: "/demo/workspace/market-stalls.webp" },
  { id: "bridge", src: "/demo/workspace/bridge-dusk.webp", alt: "A steel bridge over a river at dusk", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 11408", downloadUrl: "/demo/workspace/bridge-dusk.webp" },
  { id: "window", src: "/demo/workspace/window-light.webp", alt: "Morning light through a window onto a desk", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 67320", downloadUrl: "/demo/workspace/window-light.webp" },
  { id: "kitchen", src: "/demo/workspace/kitchen-table.webp", alt: "A kitchen table with coffee and an open laptop", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 25591", downloadUrl: "/demo/workspace/kitchen-table.webp" },
  { id: "notebook", src: "/demo/workspace/notebook-flatlay.webp", alt: "A notebook, pen and phone laid flat on linen", width: 1200, height: 800, description: "Image model 2 · 1200×800 · seed 73004", downloadUrl: "/demo/workspace/notebook-flatlay.webp" },
];

export default function LightboxExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 py-8">
      <LightboxGallery label="Generated images" images={IMAGES} />
    </div>
  );
}
