"use client";

import { useRef, useState } from "react";
import { OutcomeButton } from "@/components/ui/some-uiux/outcome-button/outcome-button";

export const title = "Clearing out photos";
export const flush = true;

const START = [
  { id: "blurred", name: "Blurred", count: 38, size: 212 },
  { id: "double", name: "Taken twice", count: 91, size: 604 },
  { id: "screens", name: "Pictures of the screen", count: 127, size: 148 },
];

const Bin = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M3 4.5h10M6.5 4.5v-2h3v2M4.25 4.5l.6 9h6.3l.6-9M6.75 7v4M9.25 7v4" />
  </svg>
);

export default function ClearingOutPhotosExample() {
  const [piles, setPiles] = useState(START);
  const freed = START.reduce((n, p) => n + p.size, 0) - piles.reduce((n, p) => n + p.size, 0);
  const note = useRef<HTMLParagraphElement>(null);
  return (
    <div className="mx-auto w-full max-w-lg px-3 py-6 sm:py-10">
      <ul className="divide-y rounded-2xl border bg-card shadow-xs empty:hidden">
        {piles.map((pile) => (
          <li key={pile.id} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium">{pile.name}</span>
              <span className="block text-[12.5px] text-muted-foreground tabular-nums">{pile.count} photos</span>
            </span>
            <OutcomeButton
              align="end"
              variant="secondary"
              icon={Bin}
              aria-describedby="photos-kept"
              outcome={`frees ${pile.size} MB`}
              onClick={() => {
                setPiles((all) => all.filter((p) => p.id !== pile.id));
                note.current?.focus({ preventScroll: true });
              }}
            >
              Bin
              <span className="sr-only"> {pile.name.toLowerCase()}</span>
            </OutcomeButton>
          </li>
        ))}
      </ul>
      <p ref={note} tabIndex={-1} id="photos-kept" role="status" className="mt-3 px-1 text-[13px] text-muted-foreground tabular-nums outline-none">
        {freed ? `${freed} MB freed. ` : ""}Binned photos stay in the bin for 30 days.
      </p>
    </div>
  );
}
