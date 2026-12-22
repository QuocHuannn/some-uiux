"use client";

import { useSyncExternalStore } from "react";

/**
 * The item pages this browser opened last, newest first: slugs in localStorage only (no account, nothing sent anywhere).
 * The search lists them before anything is typed. The server HTML and the first client render see none.
 */
const KEY = "su-recent";
const KEEP = 8;
const EMPTY: readonly string[] = [];
let raw: string | null = null;
let cached: readonly string[] = EMPTY;
const listeners = new Set<() => void>();

function snapshot(): readonly string[] {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: nothing remembered */
  }
  if (now !== raw) {
    raw = now;
    try {
      const list: unknown = now ? JSON.parse(now) : [];
      cached = Array.isArray(list) ? list.filter((s): s is string => typeof s === "string").slice(0, KEEP) : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const useRecentPages = (): readonly string[] => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

/** Puts a page at the front of the list. */
export function rememberPage(slug: string) {
  const next = [slug, ...snapshot().filter((s) => s !== slug)].slice(0, KEEP);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return;
  }
  for (const l of listeners) l();
}
