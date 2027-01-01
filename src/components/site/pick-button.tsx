"use client";

import { cn } from "@/lib/utils";
import { PickIcon } from "./icons";
import { togglePick, usePicks } from "./picks";

/**
 * Picks an item: a plus that becomes a tick (aria-pressed, named after the item). Beside a link, never in it. `label`
 * draws it as a button with words, for a page's own actions.
 */
export function PickButton({ slug, title, label = false, className }: { slug: string; title: string; label?: boolean; className?: string }) {
  const on = usePicks().includes(slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Pick ${title}`}
      title={on ? "In your picks" : "Add to your picks"}
      onClick={() => togglePick(slug)}
      className={cn("site-pick", label ? "site-btn" : "site-ib", className)}
    >
      <PickIcon />
      {label && (
        // Both words hold the width, so picking moves nothing beside it.
        <span aria-hidden="true" className="grid text-left">
          <span className={cn("col-start-1 row-start-1", on && "invisible")}>Pick it</span>
          <span className={cn("col-start-1 row-start-1", !on && "invisible")}>Picked</span>
        </span>
      )}
    </button>
  );
}
