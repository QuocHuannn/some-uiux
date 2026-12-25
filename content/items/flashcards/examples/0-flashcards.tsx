"use client";

import { useState } from "react";
import { Flashcards, type CardProgress, type StudyCard } from "@/components/ui/some-uiux/flashcards/flashcards";

export const title = "Flashcards";
export const flush = true;

const word = (id: string, pt: string, en: string, note: string): StudyCard => ({ id, front: { text: pt, lang: "pt" }, back: { text: en, note } });
const CARDS: StudyCard[] = [
  word("saudade", "a saudade", "longing for somebody or something", "Tenho saudades do mar. I miss the sea."),
  word("maresia", "a maresia", "the smell of the sea", "A casa cheira a maresia. The house smells of the sea."),
  word("esplanada", "a esplanada", "tables outside a café", "Vamos para a esplanada? Shall we sit outside?"),
  word("troco", "o troco", "change, from a payment", "Fique com o troco. Keep the change."),
  word("madrugar", "madrugar", "to get up very early", "Amanhã tenho de madrugar. I have to be up early tomorrow."),
  word("guardanapo", "o guardanapo", "napkin", "Traz mais guardanapos, por favor. Bring more napkins, please."),
  word("desenrascar", "desenrascar-se", "to find a way out with what you have", "Ele desenrasca-se sempre. He always manages."),
];

const DAY = 86_400_000;
const known = (days: number, ago: number, ease = 2.5): CardProgress => ({ days, ease, step: null, reviews: 4, lapses: 0, last: Date.now() - ago * DAY, due: Date.now() + (days - ago) * DAY });

export default function FlashcardsExample() {
  // From your database. Three of the words were learned before and are up again; one is not up yet.
  const [progress] = useState<Record<string, CardProgress>>(() => ({ troco: known(9, 9), guardanapo: known(21, 24, 2.3), esplanada: known(4, 4), madrugar: known(12, 3) }));
  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <h2 className="mb-1 text-lg font-semibold tracking-tight">Portuguese for a month in Olhão</h2>
      <p className="mb-5 text-[13px] text-muted-foreground">Turn a card, then say how well you knew it.</p>
      <Flashcards label="Portuguese words" cards={CARDS} progress={progress} />
    </div>
  );
}
