"use client";

import { LightboxGallery, type LightboxImage } from "@/components/ui/some-uiux/lightbox/lightbox";

export const title = "Masonry with gestures";

const S = "/demo/marketing/template-studio-landing";

const SHOOT: LightboxImage[] = [
  { id: "globe", src: `${S}/globe.webp`, alt: "A lighthouse figure inside a glass sphere", width: 778, height: 1000, caption: "Keeper", description: "Product still · 50 mm" },
  { id: "greenhouse", src: `${S}/greenhouse.webp`, alt: "A lit glasshouse on a misty hill at dusk", width: 1000, height: 650, caption: "Glasshouse", description: "Long exposure · 8 s" },
  { id: "fox", src: `${S}/fox.webp`, alt: "A glazed ceramic fox on a teal shelf", width: 1000, height: 1000, caption: "Shelf fox", description: "Window light · 85 mm" },
  { id: "prism", src: `${S}/prism.webp`, alt: "A prism splitting a beam into a rainbow on a white floor", width: 1344, height: 768, caption: "Split beam", description: "Studio · single strobe" },
  { id: "marble", src: `${S}/marble.webp`, alt: "White marble with dark veins and a gold seam", width: 778, height: 1000, caption: "Seam", description: "Macro · 100 mm" },
  { id: "boat", src: `${S}/boat.webp`, alt: "A white paper boat on dark blue water", width: 1000, height: 737, caption: "First voyage", description: "Tank set · one flash" },
  { id: "desert", src: `${S}/desert.webp`, alt: "A sculpted sand dune lit warm from the side", width: 801, height: 1000, caption: "Salt dune", description: "Tabletop · 35 mm" },
  { id: "room", src: `${S}/room.webp`, alt: "An empty white studio with a stool and a softbox", width: 1344, height: 768, caption: "Empty cyc", description: "Set before the shoot" },
];

export default function LightboxMasonryExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-8">
      <LightboxGallery label="Studio stills" images={SHOOT} layout="masonry" columns={3} />
    </div>
  );
}
