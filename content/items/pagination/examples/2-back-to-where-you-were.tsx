"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Pagination } from "@/components/ui/some-uiux/pagination";

export const title = "Back to where you were";
export const flush = true;

const BOOKS: [name: string, by: string, note: string][] = [
  ["A Winter of Small Boats", "Runa Eide", "Spine faded, pages clean."],
  ["The Baker’s Daughter Counts", "Luca Ferrante", "A name inside the cover."],
  ["Salt Roads", "Nadia Rahmani", "Like new."],
  ["Letters to a Beekeeper", "Tomasz Wrona", "Two pages turned down."],
  ["What the Hedge Knew", "Imogen Hale", "Jacket torn at the top."],
  ["Eleven Ferries", "Kwame Asante", "Like new."],
  ["The Night Gardener’s Almanac", "Yui Tanabe", "Pencil notes in March."],
  ["A House With Four Doors", "Adaeze Obi", "Good, a little loose."],
  ["Slow Trains North", "Runa Eide", "Tea stain on the back."],
  ["The Cartographer’s Cook", "Mateo Quiroga", "Clean, no jacket."],
  ["Under the Weir", "Imogen Hale", "Like new."],
  ["Seven Kinds of Rain", "Yui Tanabe", "Library stamp on page one."],
  ["Bread and Other Letters", "Luca Ferrante", "Good."],
];
const SIZE = 4;

export default function BackToWhereYouWereExample() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);

  // Into a book: its heading takes focus. Back out: the row you came from does.
  useEffect(() => {
    if (open !== null) {
      last.current = open;
      area.current?.querySelector<HTMLElement>("h3")?.focus();
    } else if (last.current !== null) {
      area.current?.querySelector<HTMLElement>(`[data-book="${last.current}"]`)?.focus();
      last.current = null;
    }
  }, [open]);

  const book = open === null ? undefined : BOOKS[open];
  const first = (page - 1) * SIZE;
  // Reading on past the end of a page turns the page too, so Back lands on the book you just saw.
  const read = (i: number) => {
    setOpen(i);
    setPage(Math.floor(i / SIZE) + 1);
  };

  return (
    <div ref={area} className="mx-auto min-h-88 w-full max-w-md p-3 sm:py-8">
      {book && open !== null ? (
        <article>
          <Button variant="ghost" size="sm" className="-ml-3" onClick={() => setOpen(null)}>
            Back to page {page}
          </Button>
          <h3 tabIndex={-1} className="mt-3 text-xl font-semibold tracking-tight text-balance outline-none">
            {book[0]}
          </h3>
          <p className="mt-1 text-[13.5px] text-muted-foreground">{book[1]}</p>
          <p className="mt-4 text-[13.5px] leading-relaxed">{book[2]} £4, or three for £10. We hold it at the counter for two days.</p>
          {open + 1 < BOOKS.length && (
            <Button variant="secondary" size="sm" className="mt-5" onClick={() => read(open + 1)}>
              Next book
            </Button>
          )}
        </article>
      ) : (
        <>
          <h3 className="text-[15px] font-semibold tracking-tight">Second-hand this week</h3>
          <ul className="mt-3 min-h-[229px] divide-y border-y text-[13.5px]">
            {BOOKS.slice(first, first + SIZE).map(([name, by], i) => (
              <li key={name}>
                <button type="button" data-book={first + i} onClick={() => read(first + i)} className="-mx-2 block h-14 w-[calc(100%+1rem)] cursor-pointer px-2 rounded-md text-left transition-colors duration-(--su-dur-fast) hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                  <span className="block truncate font-medium">{name}</span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">{by}</span>
                </button>
              </li>
            ))}
          </ul>
          <Pagination aria-label="Books" variant="compact" size="sm" className="mt-3" page={page} onPageChange={setPage} total={BOOKS.length} pageSize={SIZE} noun="books" />
        </>
      )}
    </div>
  );
}
