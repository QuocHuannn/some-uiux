"use client";

import { useState } from "react";
import { Bookshelf, type BookshelfBook } from "@/components/ui/some-uiux/bookshelf/bookshelf";

export const title = "Bookshelf";

const BOOKS: (BookshelfBook & { note: string })[] = [
  { id: "tides", title: "The Patient Tide", author: "Mirela Okafor", tone: "sky", height: 226, thickness: 38, note: "A lighthouse keeper's year, told one logbook entry at a time." },
  { id: "salt", title: "Salt and Small Hours", author: "Teodor Lind", tone: "ink", height: 244, thickness: 46, note: "Essays written on night trains between six cities." },
  { id: "orchard", title: "An Orchard in Winter", author: "Hana Brückner", tone: "moss", height: 212, thickness: 34, note: "How a family keeps an old apple orchard alive through a hard decade." },
  { id: "kiln", title: "Kiln Notes", author: "Dario Esposito", tone: "clay", height: 236, thickness: 42, note: "A potter's working notebook: glazes that failed, and the two that did not." },
  { id: "maps", title: "Maps of Places That Moved", author: "Ines Carvalho", tone: "saffron", height: 252, thickness: 50, note: "Rivers that changed course, coasts that crept inland, towns that followed." },
  { id: "quiet", title: "The Quiet Engine", author: "Samuel Achterberg", tone: "slate", height: 220, thickness: 40, note: "A short history of clocks, and of the people who wound them." },
  { id: "plum", title: "Plum Season", author: "Yuna Park", tone: "plum", height: 206, thickness: 36, note: "Three sisters, one summer kitchen and a recipe nobody wrote down." },
  { id: "rust", title: "Rust Belt Botany", author: "Colm Fairweather", tone: "rust", height: 240, thickness: 44, note: "The wild plants that took back a closed steelworks, field by field." },
  { id: "sand", title: "Letters from the Dune Station", author: "Amara Nwosu", tone: "sand", height: 230, thickness: 38, note: "Correspondence from a research hut on a moving dune." },
];

export default function BookshelfExample() {
  const [open, setOpen] = useState<string | null>("kiln");
  const book = BOOKS.find((b) => b.id === open);
  return (
    <div className="mx-auto w-full max-w-[720px] py-6">
      <Bookshelf label="Reading list" books={BOOKS} value={open} onValueChange={setOpen} />
      <p aria-live="polite" className="mx-auto mt-5 min-h-[44px] max-w-[460px] px-4 text-center text-[13.5px] leading-[22px] text-pretty text-muted-foreground">
        {book ? (
          <>
            <span className="font-medium text-foreground">{book.title}.</span> {book.note}
          </>
        ) : (
          "Choose a book to turn it round."
        )}
      </p>
    </div>
  );
}
