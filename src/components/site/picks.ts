"use client";

import { useSyncExternalStore } from "react";

/**
 * Your picks: the slugs someone picked, oldest first, in this browser's localStorage only (no account, nothing sent).
 * It is the list that was called Saved: the same key, so nobody's list is lost. Read through useSyncExternalStore: the
 * server HTML and the first client render show none, the real list follows right after hydration, in every tab.
 */
const KEY = "su-saved";
const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let cached: readonly string[] = EMPTY;
/** The browser refused to store the list: it lives in `cached` until the page is left. */
let memoryOnly = false;

function snapshot(): readonly string[] {
  if (memoryOnly) return cached;
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: nothing picked */
  }
  if (now !== raw) {
    raw = now;
    try {
      const list: unknown = now ? JSON.parse(now) : [];
      cached = Array.isArray(list) ? [...new Set(list.filter((s): s is string => typeof s === "string"))] : EMPTY;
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

/** The picked slugs, oldest first (none in the server HTML and until hydrated). */
export const usePicks = (): readonly string[] => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

function store(next: readonly string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    memoryOnly = false;
  } catch {
    memoryOnly = true;
    cached = next;
  }
  for (const l of listeners) l();
}

/** Picks an item, or takes it off the list; true when it is on it now. */
export function togglePick(slug: string): boolean {
  const now = snapshot();
  const on = !now.includes(slug);
  store(on ? [...now, slug] : now.filter((s) => s !== slug));
  return on;
}
export const clearPicks = () => store(EMPTY);
/** Puts a cleared list back, before whatever was picked since. */
export const restorePicks = (list: readonly string[]) => store([...new Set([...list, ...snapshot()])]);
