"use client";

import { ProductReviews, type Review } from "@/components/ui/some-uiux/product-reviews/product-reviews";

export const title = "Product Reviews";
export const flush = true;

const REVIEWS: Review[] = [
  {
    id: "r1",
    author: "Ada Park",
    avatar: "/demo/team/ada-park.jpg",
    score: 5,
    title: "Fountain pen people, this is the one",
    body: "I have filled four of these since spring. A broad nib and a wet ink sit on the page without feathering, and nothing shows through unless you go over the same line three times.\n\nIt lies flat from the first page, which matters more than I thought it would: I write on trains with the book on my knee. The ribbon frayed after two months, so I sealed the end with a lighter. That is the only complaint I have, and it took me ten seconds.\n\nBuy the plain one if you draw. The dots are light, but you will see them in a scan.",
    date: "2026-11-28",
    verified: true,
    variant: "Forest, dotted",
    helpful: 41,
    photos: [
      { src: "/demo/workspace/notebook-flatlay.webp", alt: "The notebook lying open and flat on linen next to a pen", width: 1536, height: 1024 },
      { src: "/demo/stationery/fountain-pen.webp", alt: "A copper fountain pen", width: 1024, height: 1024 },
    ],
  },
  { id: "r2", author: "Tomás Ortega", avatar: "/demo/avatars/tomas-ortega.svg", score: 4, title: "Good paper, tight elastic", body: "The elastic leaves a dent in the cover if you store it full. Everything else is as described.", date: "2026-12-14", verified: true, variant: "Forest, plain", helpful: 12, reply: { from: "Papelaria Lume", date: "2026-12-15", body: "Thank you, Tomás. We loosened the elastic by 6 mm in the December batch. Write to us with your order number and we will send you one." } },
  { id: "r3", author: "Emeka Nwosu", avatar: "/demo/team/emeka-nwosu.jpg", score: 5, body: "Second one. My daughter took the first.", date: "2026-12-02", verified: true, variant: "Forest, lined", helpful: 9 },
  { id: "r4", author: "Freya Holm", avatar: "/demo/team/freya-holm.jpg", score: 2, title: "Pages came loose", body: "Eight pages came out in one piece around week three. The shop sent a new one the same day and that one is fine, so I am not going lower than two, but I had meeting notes on those pages.", date: "2026-10-19", verified: true, variant: "Forest, dotted", helpful: 27, reply: { from: "Papelaria Lume", date: "2026-10-20", body: "Sorry, Freya. It was a binding fault in one box of forty. We have checked the rest by hand." } },
  { id: "r5", author: "Linh Trần", avatar: "/demo/avatars/linh-tran.svg", score: 5, title: "My desk, every morning", body: "Fits an A5 sleeve with room for a pencil. The green is darker than in the shop’s photo, closer to a bottle.", date: "2026-12-20", variant: "Forest, plain", helpful: 3, photos: [{ src: "/demo/workspace/window-light.webp", alt: "A desk by a window with a laptop and a mug", width: 1536, height: 1024 }] },
  { id: "r6", author: "Bruno Costa", avatar: "/demo/team/bruno-costa.jpg", score: 4, body: "Works with the blue ink from the same shop. Leave it a minute to dry.", date: "2026-11-05", verified: true, variant: "Forest, lined", helpful: 6, photos: [{ src: "/demo/stationery/ink-bottle.webp", alt: "A square bottle of blue ink", width: 1024, height: 1024 }] },
  { id: "r7", author: "Priya Nair", avatar: "/demo/avatars/priya-nair.svg", score: 3, body: "A fine notebook for the price of a very good one.", date: "2026-09-30", verified: true, variant: "Forest, lined", helpful: 15 },
  { id: "r8", author: "J.", score: 5, body: "👍", date: "2026-12-22", variant: "Forest, plain" },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ProductReviewsExample() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
        <img src="/demo/stationery/notebook.webp" alt="A dark green cloth notebook with an elastic band" width={72} height={72} className="size-18 rounded-[10px] border border-border object-cover" />
        <div>
          <p className="text-[16px] font-semibold tracking-[-0.01em]">Field notebook, A5</p>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">Papelaria Lume · €18</p>
        </div>
      </div>
      <ProductReviews label="Reviews of the field notebook" reviews={REVIEWS} pageSize={4} locale="en-GB" onSubmit={() => wait(900)} onHelpful={() => wait(250)} />
    </div>
  );
}
