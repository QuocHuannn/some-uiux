"use client";

import { useState } from "react";
import { Flashcards, type CardProgress, type StudyCard } from "@/components/ui/some-uiux/flashcards/flashcards";

export const title = "Nothing up today";
export const flush = true;

const KNOTS: StudyCard[] = [
  { id: "bowline", front: "Which knot makes a loop that does not slip?", back: { text: "The bowline", note: "Up through the hole, round the tree, back down the hole." } },
  { id: "clove", front: "Which knot ties a fender to a rail in two turns?", back: { text: "The clove hitch", note: "Quick to tie and quick to undo. Add a half hitch if it has to stay overnight." } },
  { id: "sheet", front: "Two ropes, one thick and one thin. Which knot joins them?", back: { text: "The sheet bend", note: "The bight goes in the thicker rope." } },
];
const DAY = 86_400_000;

export default function NothingUpExample() {
  const [progress] = useState<Record<string, CardProgress>>(() => Object.fromEntries(KNOTS.map((k, i) => [k.id, { days: 6 + i * 4, ease: 2.5, step: null, reviews: 5, lapses: 0, last: Date.now() - 2 * DAY, due: Date.now() + (4 + i * 4) * DAY }])));
  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <Flashcards label="Knots" cards={KNOTS} progress={progress} height={260} />
    </div>
  );
}
