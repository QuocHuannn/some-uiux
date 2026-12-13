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

function snapshot(): ReadonlySet<string> {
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

/** Saves or forgets an item; a browser that refuses storage keeps nothing. */
export function toggleSaved(slug: string) {
  const next = new Set(snapshot());
  if (next.has(slug)) next.delete(slug);
  else next.add(slug);
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    return;
  }
  for (const l of listeners) l();
}

/**
 * A heart that saves the item in this browser: a toggle button (aria-pressed) named after the item. `className`
 * places it; it is not inside the item's link (a button in a link is not allowed), so put it beside or over the card.
 */
export function SaveButton({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const on = useSaved().has(slug);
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
