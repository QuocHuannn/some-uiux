"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./gallery-controls";

/**
 * Saved items: slugs kept in this browser's localStorage only (no account, nothing sent anywhere). Read through
 * useSyncExternalStore, so the server HTML and the first client render show nothing saved and the real list follows
 * right after hydration; every tab and every hook on the page follow a change (the storage event covers other tabs).
 */
const KEY = "su-saved";
const EMPTY: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
let raw: string | null = null;
let cached: ReadonlySet<string> = EMPTY;
/** The browser refused to store the list: it lives in `cached` until the page is left. */
let memoryOnly = false;

function snapshot(): ReadonlySet<string> {
  if (memoryOnly) return cached;
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: nothing saved */
  }
  if (now !== raw) {
    raw = now;
    try {
      const list: unknown = now ? JSON.parse(now) : [];
      cached = new Set(Array.isArray(list) ? list.filter((s): s is string => typeof s === "string") : []);
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The saved slugs (empty in the server HTML and until hydrated). */
export function useSaved(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/** Saves or forgets an item; a browser that refuses storage keeps the list for this visit only. */
export function toggleSaved(slug: string) {
  const next = new Set(snapshot());
  if (next.has(slug)) next.delete(slug);
  else next.add(slug);
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
    memoryOnly = false;
  } catch {
    memoryOnly = true;
    cached = next;
  }
  for (const l of listeners) l();
}

/**
 * A heart that saves the item in this browser: a toggle button (aria-pressed) named after the item. `className`
 * places it; `labelled` draws it as a button with the word beside the heart, for a page's own actions. It is not inside the item's link (a button in a link is not allowed), so put it beside or over the card.
 */
export function SaveButton({ slug, title, labelled = false, className }: { slug: string; title: string; labelled?: boolean; className?: string }) {
  const on = useSaved().has(slug);
  if (labelled)
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={`Save ${title}`}
        title="Kept in this browser. Find it under Saved in the gallery or the search."
        onClick={() => toggleSaved(slug)}
        className={cn("inline-flex h-8 flex-none items-center gap-1.5 rounded-lg border bg-card px-2.5 text-[13px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted/60 pointer-coarse:h-10", FOCUS, className)}
      >
        <Heart aria-hidden="true" className={cn("size-3.5", on ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")} fill={on ? "currentColor" : "none"} />
        {/* Both words hold the width, so saving moves nothing beside it. */}
        <span aria-hidden="true" className="grid text-left">
          <span className={cn("col-start-1 row-start-1", on && "invisible")}>Save</span>
          <span className={cn("col-start-1 row-start-1", !on && "invisible")}>Saved</span>
        </span>
      </button>
    );
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Save ${title}`}
      title={on ? "Saved in this browser" : "Save in this browser"}
      onClick={() => toggleSaved(slug)}
      className={cn(
        "grid size-8 place-items-center rounded-full border bg-background/90 text-muted-foreground shadow-sm backdrop-blur-sm transition-[color,opacity,scale] duration-(--su-dur-fast) hover:text-foreground active:scale-90 pointer-coarse:size-10 motion-reduce:transition-none",
        on && "text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300",
        FOCUS,
        className,
      )}
    >
      <Heart aria-hidden="true" className="size-4" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
