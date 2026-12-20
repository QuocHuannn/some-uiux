"use client";

import { useId, useState } from "react";
import { CartFly, CartFlyAdd, CartFlyTarget } from "@/components/ui/some-uiux/cart-fly/cart-fly";

export const title = "Saving to a reading list";
export const flush = true;

// Any counter that collects things works as the target: here a reading list in a magazine's header.
const STORIES = [
  { id: "markets", title: "Twelve markets worth the early alarm", meta: "Travel · 9 min", image: "/demo/workspace/market-stalls.webp" },
  { id: "bridge", title: "One bridge at dusk, drawn from four banks", meta: "Cities · 6 min", image: "/demo/workspace/bridge-dusk.webp" },
  { id: "table", title: "What a kitchen table taught us about meetings", meta: "Work · 12 min", image: "/demo/workspace/kitchen-table.webp" },
];

const BookmarkIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 3.5h9v13l-4.5-3.25L5.5 16.5z" />
  </svg>
);

export default function ReadingListExample() {
  const [saved, setSaved] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const listId = useId();
  return (
    <div className="px-3 py-8 sm:px-8">
      <CartFly
        count={saved.length}
        countLabel={(n) => (n === 0 ? "empty" : n === 1 ? "1 story" : `${n} stories`)}
        announce={(name, _n, label) => `Saved “${name}”. Reading list: ${label}.`}
      >
        <div className="mx-auto max-w-[620px] rounded-2xl border bg-card shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b py-2 pr-2 pl-4">
            <span className="text-[14px] font-semibold tracking-[-0.01em]">The Long Weekend</span>
            <CartFlyTarget
              label="Reading list"
              icon={<BookmarkIcon />}
              accessibleName={(c) => `Reading list, ${c}`}
              onClick={() => setOpen((o) => !o)}
              buttonProps={{ "aria-expanded": open, "aria-controls": listId }}
            />
          </div>
          <div id={listId} hidden={!open} className="border-b bg-muted/40 px-4 py-3">
            {saved.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">Nothing saved yet. Save a story and it lands here.</p>
            ) : (
              <ol className="grid gap-1 text-[13px]">
                {saved.map((id) => (
                  <li key={id} className="truncate">
                    {STORIES.find((s) => s.id === id)?.title}
                  </li>
                ))}
              </ol>
            )}
          </div>
          <ul className="grid gap-4 p-4 sm:grid-cols-3">
            {STORIES.map((s) => {
              const isSaved = saved.includes(s.id);
              return (
                <li key={s.id} data-su-cart-fly-item="" className="grid content-start gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-su-cart-fly-image="" src={s.image} alt="" width={180} height={120} className="aspect-[3/2] w-full rounded-lg bg-muted object-cover" />
                  <p className="text-[13.5px] leading-snug font-medium">{s.title}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-muted-foreground">{s.meta}</span>
                    <CartFlyAdd
                      name={s.title}
                      variant="outline"
                      size="xs"
                      label="Save"
                      doneLabel="Saved"
                      added={isSaved}
                      onAdd={() => setSaved((all) => (all.includes(s.id) ? all : [...all, s.id]))}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </CartFly>
    </div>
  );
}
