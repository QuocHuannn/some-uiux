"use client";

import { GlassBallGallery, type GlassBallImage } from "@/components/ui/some-uiux/glass-ball-gallery/glass-ball-gallery";

export const title = "Glass Ball Gallery";
export const flush = true;

const HOUSE: GlassBallImage[] = [
  { id: "courtyard", src: "/demo/rooms/courtyard-lit.webp", alt: "A courtyard with lanterns lit at dusk", caption: "The courtyard at dusk" },
  { id: "bay", src: "/demo/guesthouse/bay.webp", alt: "A bedroom with a bay window", caption: "The bay room" },
  { id: "dining", src: "/demo/rooms/dining-lit.webp", alt: "A dining table under warm lamps", caption: "Dinner for twelve" },
  { id: "loft", src: "/demo/guesthouse/loft.webp", alt: "A bed under a sloping roof", caption: "The loft" },
  { id: "garden", src: "/demo/rooms/garden.webp", alt: "A bed with a mustard cover beside an open garden window", caption: "The garden room" },
  { id: "pantry", src: "/demo/guesthouse/pantry.webp", alt: "A pink room with a bed under a wall of shelves", caption: "The pantry room" },
  { id: "library", src: "/demo/rooms/library.webp", alt: "Shelves full of books behind a low sofa", caption: "The library" },
  { id: "twins", src: "/demo/guesthouse/twins.webp", alt: "A room with two single beds", caption: "The twin room" },
  { id: "bread", src: "/demo/workshops/bread.webp", alt: "Loaves of bread on a wooden table", caption: "Bread on Saturdays" },
  { id: "shed", src: "/demo/guesthouse/shed.webp", alt: "A wooden cabin with a stove, open to the sea", caption: "The boat shed" },
  { id: "bath", src: "/demo/rooms/bath.webp", alt: "A bathtub beside a window", caption: "The tub upstairs" },
  { id: "attic", src: "/demo/rooms/attic.webp", alt: "A bed with green blankets under the attic roof", caption: "The attic" },
  { id: "clay", src: "/demo/workshops/clay.webp", alt: "Clay bowls drying on a shelf", caption: "Clay in the barn" },
];

export default function TheHouseExample() {
  return (
    <div className="p-4 sm:p-6">
      <GlassBallGallery label="Pictures of the house" images={HOUSE} />
    </div>
  );
}
