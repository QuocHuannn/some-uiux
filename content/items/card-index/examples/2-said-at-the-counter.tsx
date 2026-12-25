"use client";

import { useState } from "react";
import { CardIndex, type IndexCard } from "@/components/ui/some-uiux/card-index/card-index";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Said at the counter";

const NOTES = [
  { id: "oduya", who: "Oduya", what: "Resoled boots", said: "You told me not to bother with the brown pair, and that they would cost more than new ones. I went home and thought about it. Here are the black ones.", when: "Mrs Oduya, second visit" },
  { id: "park", who: "Park", what: "Zip on a tent bag", said: "Ready a day early, and he had written on the ticket which end not to pull. My son can read, so it should last.", when: "Jin Park, August" },
  { id: "reis", who: "Reis", what: "Work shoes, heels", said: "I stand for nine hours. These are the third heels and still the first shoes.", when: "A. Reis, nurse, every spring" },
  { id: "lund", who: "Lund", what: "Dog lead", said: "It was four stitches. He would not take money for it, so I am writing this instead.", when: "Kaj Lund and Pepper" },
];
const cards: IndexCard[] = NOTES.map((n) => ({
  id: n.id,
  tab: n.who,
  content: (
    <figure className="grid h-full content-between gap-5">
      <blockquote className="text-[17px] leading-relaxed text-pretty">{n.said}</blockquote>
      <figcaption className="text-[13.5px] text-muted-foreground">{n.when}</figcaption>
    </figure>
  ),
}));

/** The jobs beside the box lead to their cards: the box follows whatever the page sets. */
export default function SaidAtTheCounterExample() {
  const [id, setId] = useState("oduya");
  return (
    <div className="mx-auto grid w-full max-w-[820px] items-center gap-6 px-1 py-2 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
      <div>
        <h3 className="text-[17px] font-semibold text-balance">Mended this year on Mill Street</h3>
        <ul className="mt-3 grid">
          {NOTES.map((n) => (
            <li key={n.id} className="border-t">
              <button type="button" aria-pressed={n.id === id} onClick={() => setId(n.id)} className={cn("min-h-10 w-full rounded-sm py-1.5 text-start text-[13.5px] transition-colors", n.id === id ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}>
                {n.what}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <CardIndex label="Notes from customers" cards={cards} value={id} onValueChange={setId} controls={false} className="[--su-ci-tint:var(--chart-3)]" />
    </div>
  );
}
