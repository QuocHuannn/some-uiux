"use client";

import { SpoilerDust, SpoilerItem } from "@/components/ui/some-uiux/spoiler-dust/spoiler-dust";

export const title = "Flashcards";

const CARDS = [
  { q: "Which planet rolls around the Sun on its side?", a: "Uranus" },
  { q: "How many hearts does an octopus have?", a: "Three" },
  { q: "What is the only letter that does not appear in any U.S. state name?", a: "Q" },
];

export default function FlashcardsExample() {
  return (
    <SpoilerDust className="mx-auto w-full max-w-[420px] py-4" formatStatus={(label, open) => (open ? `Answer to ${label} shown` : `Answer to ${label} hidden`)}>
      <ol className="flex flex-col gap-2.5">
        {CARDS.map((c, i) => (
          <li key={c.q} className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-4 py-3">
            <span className="text-xs text-muted-foreground tabular-nums">Card {i + 1}</span>
            <span className="text-sm font-medium text-pretty">{c.q}</span>
            <span className="text-sm">
              <span className="text-muted-foreground">Answer: </span>
              <SpoilerItem label={`card ${i + 1}`} className="font-semibold">
                {c.a}
              </SpoilerItem>
            </span>
          </li>
        ))}
      </ol>
    </SpoilerDust>
  );
}
