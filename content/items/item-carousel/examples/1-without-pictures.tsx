"use client";

import { ItemCarousel, type CarouselItem } from "@/components/ui/some-uiux/item-carousel/item-carousel";

export const title = "Without pictures, chosen";

const BOOKS: CarouselItem[] = [
  { id: "a", name: "Designing Data Systems", subtitle: "A. Rivera · 2nd edition", price: "$46" },
  { id: "b", name: "The Calm Interface", subtitle: "M. Okafor", price: "$32" },
  { id: "c", name: "Small Teams, Big Systems", subtitle: "L. Fischer", price: "$38" },
];

export default function WithoutPicturesExample() {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 py-4">
      <ItemCarousel title="Books for the reading group" items={BOOKS} />
      <ItemCarousel title="Books for the reading group" items={BOOKS} value="b" submitted />
    </div>
  );
}
