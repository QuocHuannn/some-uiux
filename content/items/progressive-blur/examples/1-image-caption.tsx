"use client";

import { ProgressiveBlur } from "@/components/ui/some-uiux/progressive-blur/progressive-blur";

export const title = "Image caption";
export const flush = true;

const PHOTOS = [
  { src: "/demo/workspace/harbour-morning.webp", alt: "Boats moored in a calm harbour in early light", title: "Harbour, 06:40", meta: "Field notes · 12 photos" },
  { src: "/demo/workspace/market-stalls.webp", alt: "Rows of market stalls under striped awnings", title: "Saturday market", meta: "Street study · 31 photos" },
  { src: "/demo/workspace/bridge-dusk.webp", alt: "A bridge lit up at dusk over dark water", title: "Bridge at dusk", meta: "Night walk · 8 photos" },
];

export default function ImageCaptionExample() {
  return (
    <div className="grid gap-4 px-4 py-12 sm:grid-cols-3 sm:px-8">
      {PHOTOS.map((p) => (
        <figure key={p.src} className="relative aspect-[4/5] overflow-hidden rounded-2xl border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.src} alt={p.alt} className="absolute inset-0 size-full object-cover" />
          <ProgressiveBlur size="45%" strength={16} tint="rgb(0 0 0 / 0.6)" />
          <figcaption className="absolute inset-x-0 bottom-0 px-4 pb-4 text-white">
            <span className="block text-[14px] font-semibold tracking-tight">{p.title}</span>
            <span className="mt-0.5 block text-[12.5px] text-white/80">{p.meta}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
