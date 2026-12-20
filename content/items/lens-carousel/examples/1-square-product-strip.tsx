"use client";

import { useState } from "react";
import { LensCarousel, type LensSlide } from "@/components/ui/some-uiux/lens-carousel/lens-carousel";

export const title = "Square pictures, controlled, with autoplay";
export const flush = true;

const GOODS: LensSlide[] = [
  { src: "/demo/stationery/notebook.webp", alt: "A green linen notebook with an elastic band", title: "Linen notebook", caption: "$18" },
  { src: "/demo/stationery/fountain-pen.webp", alt: "A terracotta fountain pen with a brass clip", title: "Terracotta fountain pen", caption: "$64" },
  { src: "/demo/stationery/ink-bottle.webp", alt: "A square glass bottle of indigo ink", title: "Indigo ink", caption: "$14" },
  { src: "/demo/stationery/washi-tape.webp", alt: "Three stacked rolls of paper tape in sage, mustard and rose", title: "Paper tape trio", caption: "$9" },
  { src: "/demo/stationery/cedar-pencils.webp", alt: "Six cedar pencils tied with cotton string", title: "Cedar pencils", caption: "$12" },
];

export default function SquareProductStripExample() {
  const [index, setIndex] = useState(2);
  return (
    <div className="grid gap-4 px-3 py-8 sm:px-6">
      <LensCarousel slides={GOODS} index={index} onIndexChange={setIndex} aspect={1} slideWidth={200} radius={24} autoplay interval={3500} label="New in the shop" />
      <ol className="flex flex-wrap justify-center gap-1.5" aria-label="Jump to a product">
        {GOODS.map((g, i) => (
          <li key={g.src}>
            <button
              type="button"
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
              className="rounded-full border px-2.5 py-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current]:border-foreground aria-[current]:text-foreground"
            >
              {g.title}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
