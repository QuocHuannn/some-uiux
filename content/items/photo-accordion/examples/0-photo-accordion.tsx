"use client";

import { PhotoAccordion, type AccordionPhoto } from "@/components/ui/some-uiux/photo-accordion/photo-accordion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Photo Accordion";

const Price = ({ night, room }: { night: number; room: string }) => (
  <a href={`#${room}`} className={cn("inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-[13.5px] font-medium text-black hover:bg-white/90 pointer-coarse:h-11", focusRing, "focus-visible:outline-white")}>
    See dates <span className="text-black/70">from £{night}</span>
  </a>
);

const ROOMS: AccordionPhoto[] = [
  { id: "attic", src: "/demo/rooms/attic.webp", alt: "Bed with green linen under a sloping white ceiling, a round window with the sea behind", title: "The Attic", text: "Up two flights, with the round window that sees the ferry come in. Mind your head on the left.", action: <Price night={96} room="attic" />, focus: [74, 34] },
  { id: "garden", src: "/demo/rooms/garden.webp", alt: "Brass bed with an ochre blanket beside open doors to a wet green garden", title: "Garden Room", text: "Doors straight onto the grass. No steps anywhere, and the dog sleeps free.", action: <Price night={118} room="garden" />, focus: [32, 45] },
  { id: "library", src: "/demo/rooms/library.webp", alt: "Daybed with rust red cushions among dark blue bookshelves, one lamp lit", title: "The Library", text: "The smallest room and the first to go. A daybed for one, and four hundred books for the rain.", action: <Price night={74} room="library" />, focus: [44, 55] },
  { id: "bath", src: "/demo/rooms/bath.webp", alt: "White bathtub under a tall window in a pale pink bathroom", title: "Pink Bathroom", text: "Shared between the Library and the Attic. There is always enough hot water for two.", focus: [50, 62] },
];

export default function PhotoAccordionExample() {
  return (
    <div className="mx-auto w-full max-w-[860px] py-2">
      <PhotoAccordion label="Rooms in the house" photos={ROOMS} defaultValue="garden" />
    </div>
  );
}
