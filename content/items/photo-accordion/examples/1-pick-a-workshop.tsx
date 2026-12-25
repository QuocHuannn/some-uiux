"use client";

import { useState } from "react";
import { PhotoAccordion, type AccordionPhoto } from "@/components/ui/some-uiux/photo-accordion/photo-accordion";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Pick a workshop";

const CLASSES = [
  { id: "bread", name: "Sourdough", alt: "Three floured loaves and a proving basket on a bench", day: "Sat 9 Jan", hours: "8:00 to 13:00", price: 65, places: 2, with: "flour and coffee", text: "You shape two loaves, bake one here and take the other home to bake on Sunday.", focus: [30, 62] as const },
  { id: "clay", name: "Bowls on the wheel", alt: "Unfired grey bowls in a row beside a potter's wheel", day: "Sun 10 Jan", hours: "10:00 to 16:00", price: 90, places: 5, with: "clay and coffee", text: "Six wheels, six people. We fire what you like best and post it in three weeks.", focus: [38, 54] as const },
  { id: "loom", name: "First cloth", alt: "Floor loom with a half woven red and white striped cloth", day: "Sat 16 Jan", hours: "10:00 to 17:00", price: 110, places: 0, with: "yarn and lunch", text: "The looms are threaded when you arrive. You leave with a scarf, or most of one.", focus: [44, 48] as const },
  { id: "print", name: "Lino printing", alt: "Inked green block with a fern leaf beside its first print", day: "Sun 17 Jan", hours: "13:00 to 17:00", price: 48, places: 7, with: "ink and paper", text: "Cut a block the size of a postcard and print it until your arm gives up.", focus: [30, 60] as const },
];
const PHOTOS: AccordionPhoto[] = CLASSES.map((c) => ({ id: c.id, src: `/demo/workshops/${c.id}.webp`, alt: c.alt, title: c.name, text: c.text, focus: c.focus }));

/** The strips and the list are one choice, so either can lead. Here a strip opens on a press, not on hover. */
export default function PickAWorkshopExample() {
  const [id, setId] = useState("clay");
  const [booked, setBooked] = useState<string[]>([]);
  const now = CLASSES.find((c) => c.id === id) ?? CLASSES[0]!;
  const mine = booked.includes(now.id);
  const left = now.places;
  return (
    <div className="mx-auto grid w-full max-w-[860px] gap-4 py-2">
      <PhotoAccordion label="January workshops" photos={PHOTOS} value={id} onValueChange={setId} openOnHover={false} className="[--su-pa-h:22rem] [--su-pa-open:16rem]" />
      <div className="grid gap-4 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:gap-6 sm:p-4">
        <ul className="grid content-start">
          {CLASSES.map((c) => (
            <li key={c.id} className="border-b last:border-b-0">
              <button type="button" aria-pressed={c.id === id} onClick={() => setId(c.id)} className={cn("flex min-h-10 w-full flex-wrap items-center gap-x-3 rounded-sm py-1.5 text-start text-[13.5px] transition-colors", c.id === id ? "text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}>
                <span className={cn("min-w-0 flex-1", c.id === id && "font-medium")}>{c.name}</span>
                <span className="tabular-nums">{c.day}</span>
                <span className="w-10 text-end tabular-nums">£{c.price}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid content-start gap-2 text-[13.5px]">
          <p className="font-medium">
            {now.day}, {now.hours}
          </p>
          <p role="status" className="text-muted-foreground">
            {mine ? (now.places ? "You have a place. We sent the address by email." : "You are on the waiting list. We write if someone drops out.") : left === 0 ? "Full. We can tell you if someone drops out." : `${left} ${left === 1 ? "place" : "places"} left at £${now.price}, ${now.with} included.`}
          </p>
          <Button className="mt-1 justify-self-start" variant={mine || !left ? "secondary" : "primary"} onClick={() => setBooked(mine ? booked.filter((b) => b !== now.id) : [...booked, now.id])}>
            {mine ? (now.places ? "Give the place back" : "Leave the waiting list") : left ? "Book a place" : "Join the waiting list"}
          </Button>
        </div>
      </div>
    </div>
  );
}
