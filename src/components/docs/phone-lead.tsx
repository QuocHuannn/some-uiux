"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";

/**
 * A page's lead that, on a phone, stops after three lines with a "Read more" button, so the preview starts in the
 * first screen. The server decides whether the text is long enough to need it (`clamp`), so nothing shifts on load.
 * From sm the whole lead shows and the button is gone. The clamp is visual only: screen readers read the whole text.
 */
export function PhoneLead({ text, clamp }: { text: string; clamp: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!clamp) return text;
  return (
    <>
      <span id={id} className={cn(!open && "max-sm:line-clamp-3")}>
        {text}
      </span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        // A 40px target that takes one text line of room: the extra height overlaps the gaps around it.
        className="-my-2.5 flex min-h-10 items-center rounded-sm text-[13.5px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring sm:hidden"
      >
        {open ? "Show less" : "Read more"}
      </button>
    </>
  );
}

/**
 * A long text cut to its first lines at every width, with a button for the rest, so what the page is about stays in the
 * first screen. The cut is visual only: screen readers read the whole text. `lines`: how many show.
 */
export function FoldedText({ text, lines, more = "Read more" }: { text: string; lines: 2 | 3; more?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="flex flex-col items-start">
      <span id={id} className={cn(!open && (lines === 2 ? "line-clamp-2" : "line-clamp-3"))}>
        {text}
      </span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="-mb-1.5 flex min-h-8 items-center rounded-sm text-[13.5px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring pointer-coarse:min-h-11"
      >
        {open ? "Show less" : more}
      </button>
    </span>
  );
}
