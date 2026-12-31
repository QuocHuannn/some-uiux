"use client";

import { Star } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { StickyEase } from "@/components/ui/some-uiux/sticky-ease/sticky-ease";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Sticky Ease";
export const flush = true;

const PARTS = [
  { title: "The room", text: "Up a ladder stair, under the ridge. A double bed with a quilt from the island guild, a writing chair, and one window that frames the ferry coming in. The floor creaks near the door, and nowhere else." },
  { title: "Mornings", text: "Breakfast is on the landing from seven: oat bread, smoked trout, eggs from the yard next door. Say the night before if you catch the early boat and there will be a paper bag with your name on it." },
  { title: "Getting here", text: "The harbour is four minutes on foot, all of it downhill on the way back. Bring one bag you can carry up the ladder; the rest can stay in the dry store by the kitchen." },
  { title: "Good to know", text: "No television, and a stove that is lit from October. Two people at most. The bath is one floor down and it is never busy after nine." },
];

export default function StickyEaseExample() {
  return (
    <>
      <div
        role="region"
        aria-label="Room page, scroll to see the price card settle"
        tabIndex={0}
        className="h-[580px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="mx-auto max-w-4xl px-5 pt-8 pb-40 sm:px-8">
          <h3 className="text-[28px] leading-tight font-semibold tracking-tight">The loft at Net House</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-muted-foreground">
            <Star aria-hidden="true" className="size-3.5 fill-current" />
            4.9 from 212 stays, Harbour Lane
          </p>
          <div className="mt-6 grid gap-8 sm:grid-cols-[minmax(0,1fr)_248px] sm:gap-10">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
              <img src="/demo/guesthouse/loft.webp" alt="A bed with a blue and white quilt under a sloping white ceiling, a window to the sea" className="aspect-[4/3] w-full rounded-2xl object-cover" />
              {PARTS.map((p) => (
                <section key={p.title} className="mt-8">
                  <h4 className="text-[17px] font-semibold">{p.title}</h4>
                  <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{p.text}</p>
                </section>
              ))}
            </div>
            {/* top: where the card stops. On a phone it is an ordinary block under the text. */}
            <StickyEase as="aside" top={24} aria-label="Price" className="rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_16px_32px_-20px_rgb(0_0_0/0.25)] max-sm:static max-sm:self-stretch">
              <p>
                <span className="text-[24px] font-semibold tracking-tight tabular-nums">$148</span> <span className="text-[14px] text-muted-foreground">a night</span>
              </p>
              <dl className="mt-4 grid gap-2 border-t border-border pt-4 text-[14px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">3 nights</dt>
                  <dd className="tabular-nums">$444</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Breakfast</dt>
                  <dd>Included</dd>
                </div>
                <div className="flex justify-between gap-3 font-medium">
                  <dt>Total</dt>
                  <dd className="tabular-nums">$444</dd>
                </div>
              </dl>
              <Button size="lg" className="mt-5 w-full">
                Hold the room
              </Button>
              <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Free to cancel until 3 June</p>
            </StickyEase>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview, slowly, and watch the price card arrive</p>
      </ExamplePanel>
    </>
  );
}
