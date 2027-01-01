"use client";

import { cn } from "@/lib/utils";
import { SaveIcon } from "./icons";
import { togglePick, usePicks } from "./picks";

/**
 * Saves an item to your list in this browser: a bookmark and the word, "Save" or "Saved" (aria-pressed, named after the item).
 * Beside a link, never in it. `small`: for a tile or a row, 32px high with a mouse.
 */
export function SaveButton({ slug, title, small = false, className }: { slug: string; title: string; small?: boolean; className?: string }) {
  const on = usePicks().includes(slug);
  return (
    <button type="button" aria-pressed={on} aria-label={`Save ${title}`} onClick={() => togglePick(slug)} className={cn("site-btn site-save", className)} data-small={small ? "" : undefined}>
      <SaveIcon />
      {/* Both words hold the width, so saving moves nothing beside it. */}
      <span aria-hidden="true" className="grid text-left">
        <span className={cn("col-start-1 row-start-1", on && "invisible")}>Save</span>
        <span className={cn("col-start-1 row-start-1", !on && "invisible")}>Saved</span>
      </span>
    </button>
  );
}
