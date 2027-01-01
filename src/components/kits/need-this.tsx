"use client";

import { useState, useSyncExternalStore } from "react";
import { counting, hit } from "@/lib/hits";
import { cn } from "@/lib/utils";

const never = () => () => {};

/**
 * An anonymous vote for something the kits do not have yet. Not shown where nothing is counted (no auth Worker, a browser
 * that asks not to be tracked), rather than thank for a vote that went nowhere.
 */
export function NeedThis({ id, what, label, className }: { /** `kit-<id>` or `type-<id>`. */ id: string; what: string; /** What is needed, for screen readers. */ label: string; className?: string }) {
  const shown = useSyncExternalStore(never, counting, () => false);
  const [voted, setVoted] = useState(false);
  if (!shown) return null;
  return (
    <button
      type="button"
      aria-disabled={voted || undefined}
      onClick={() => {
        if (voted) return;
        hit({ type: "kit_vote", key: id, detail: what });
        setVoted(true);
      }}
      className={cn("site-btn min-w-32 flex-none", voted && "cursor-default text-(--site-soft)", className)}
    >
      {/* Not role="status": a button's spoken name leaves such an element out. */}
      <span aria-live="polite">{voted ? "Noted" : "I need this"}</span>
      <span className="sr-only">: {label}</span>
    </button>
  );
}
