"use client";

import { Clothesline, type HungPhoto } from "@/components/ui/some-uiux/clothesline/clothesline";

export const title = "The classroom line";

const PAINTINGS: HungPhoto[] = [
  { id: "bus", src: "/demo/paintings/bus.webp", alt: "Painting of a red bus with a yellow sun", width: 720, height: 480, caption: "Bus 14, by Tomasz" },
  { id: "rain", src: "/demo/paintings/rain.webp", alt: "Painting of a girl in yellow boots under a blue umbrella", width: 560, height: 840, caption: "Me, by Hana" },
  { id: "dog", src: "/demo/paintings/dog.webp", alt: "Painting of a very long brown dog on grass", width: 720, height: 480, caption: "Long dog, by Femi" },
  { id: "tree", src: "/demo/paintings/tree.webp", alt: "Painting of an apple tree with a small bird in it", width: 560, height: 840, caption: "Apple tree, by Lucía" },
  { id: "cat", src: "/demo/paintings/cat.webp", alt: "Painting of a black cat with green eyes on a wall", width: 720, height: 720, caption: "The boss, by Idris" },
];

/** Five sheets on a line that ends: it hangs still until somebody pulls it. */
export default function TheClassroomLineExample() {
  return (
    <div className="mx-auto w-full max-w-[1080px]">
      <div className="px-3 text-center">
        <h3 className="text-[17px] font-semibold">What we saw on the way to school</h3>
        <p className="mt-1 text-[13.5px] text-muted-foreground">Class 1B, on the line by the coats until Friday. Take yours home after that.</p>
      </div>
      <Clothesline className="mt-3" label="Paintings by class 1B" photos={PAINTINGS} loop={false} photoHeight={190} gap={28} sag={20} />
    </div>
  );
}
