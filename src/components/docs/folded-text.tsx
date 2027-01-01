"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";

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
