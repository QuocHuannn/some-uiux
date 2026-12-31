"use client";

import { GlassBallGallery, type GlassBallImage } from "@/components/ui/some-uiux/glass-ball-gallery/glass-ball-gallery";

export const title = "A hundred pictures, one of them missing";
export const flush = true;

const FILES = [
  ["workshops/loom", "A loom with coloured threads"],
  ["rooms/dining-dark", "A dining room at night"],
  ["paintings/rain", "A drawing of a girl with an umbrella"],
  ["workshops/print", "Prints of ferns on a table"],
  ["guesthouse/bay", "A bedroom with a bay window"],
  ["paintings/bus", "A drawing of a red bus"],
  ["rooms/courtyard-dark", "A courtyard at night"],
  ["workshops/bread", "Loaves of bread on a wooden table"],
  ["paintings/tree", "A drawing of an apple tree"],
  ["guesthouse/loft", "A bed under a sloping roof"],
  ["rooms/garden", "A bed beside an open garden window"],
] as const;
const ROLL: GlassBallImage[] = Array.from({ length: 100 }, (_, i) => {
  const [file, alt] = FILES[(i * 4) % FILES.length] ?? FILES[0];
  // The second one is broken on purpose.
  return { id: `frame-${i}`, src: i === 1 ? "data:image/webp;base64,AAAA" : `/demo/${file}.webp`, alt: `Frame ${i + 1}: ${alt}`, caption: `Frame ${i + 1}` };
});

export default function HundredExample() {
  return (
    <div className="p-4 sm:p-6">
      <GlassBallGallery label="Contact sheet" images={ROLL} />
    </div>
  );
}
