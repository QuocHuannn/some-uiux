"use client";

import { ProductReviews, type Review } from "@/components/ui/some-uiux/product-reviews/product-reviews";

export const title = "Guests of a small hotel";
export const flush = true;

const STAYS: Review[] = [
  { id: "s1", author: "Jonah Feld", avatar: "/demo/avatars/jonah-feld.svg", score: 5, title: "Ask for the room over the boats", body: "Room 4 looks straight down on the slip. You wake to somebody coiling rope. Breakfast is one long table and whatever came out of the oven.", date: "2026-10-04", verified: true, variant: "Two nights, room 4", photos: [{ src: "/demo/workspace/harbour-morning.webp", alt: "Fishing boats in still water at sunrise", width: 1536, height: 1024 }, { src: "/demo/workspace/kitchen-table.webp", alt: "A bowl of fruit on the long kitchen table", width: 1536, height: 1024 }] },
  { id: "s2", author: "Sana Whitfield", avatar: "/demo/avatars/sana-whitfield.svg", score: 3, title: "Lovely house, thin walls", body: "We heard the whole of the football match next door. Bring earplugs or take the attic. The hosts were kind about it and moved us for the second night.", date: "2026-09-12", verified: true, variant: "Two nights, room 2", reply: { from: "Inês, Quay House", date: "2026-09-14", body: "You were right about room 2. It has a second door since last week." } },
  { id: "s3", author: "Leo Duarte", avatar: "/demo/avatars/leo-duarte.svg", score: 5, body: "Walked back over the bridge every evening. I would come again for that alone.", date: "2026-08-23", verified: true, variant: "Five nights, attic", photos: [{ src: "/demo/workspace/bridge-dusk.webp", alt: "A stone bridge with lamps lit at dusk", width: 1536, height: 1024 }] },
];

/** Scores from the card at the front desk, most of them without words. */
const CARDS = [2, 3, 14, 61, 132];

export default function HotelExample() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <ProductReviews reviews={STAYS} counts={CARDS} defaultSort="newest" locale="en-GB" messages={{ title: "What guests say", verified: "Stayed here", photosTitle: "Photos from guests", showingAll: "{total} guests wrote something", emptyHint: "Be the first to say how you slept." }} />
    </div>
  );
}
