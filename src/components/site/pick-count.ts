"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePicks } from "./picks";

/** Picks the site no longer has, found out once a release: `{ version, gone: [slug] }` in this browser. */
const KEY = "su-saved-gone";
interface Checked {
  version?: string;
  gone: readonly string[];
}
const NONE: Checked = { gone: [] };
const listeners = new Set<() => void>();
let raw: string | null = null;
let checked = NONE;

function read(): Checked {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    return checked;
  }
  if (now !== raw) {
    raw = now;
    try {
      const v = JSON.parse(now ?? "null") as Checked | null;
      checked = Array.isArray(v?.gone) ? v : NONE;
    } catch {
      checked = NONE;
    }
  }
  return checked;
}
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

/**
 * How many picks there are, without those the site no longer has. Somebody with picks fetches the search's index once a
 * release, when the page is idle, to find out; nobody else does.
 */
export function usePickCount(version: string | undefined): number {
  const picks = usePicks();
  const { version: of, gone } = useSyncExternalStore(subscribe, read, () => NONE);
  const due = picks.length > 0 && version !== undefined && of !== version;
  useEffect(() => {
    if (!due) return;
    const look = () =>
      // Fetched, so that the header's own script stays small.
      void import("./search-index")
        .then((m) => m.loadSearchIndex())
        .then((index) => {
          const known = new Set(index.entries.map((e) => e.slug));
          try {
            localStorage.setItem(KEY, JSON.stringify({ version, gone: picks.filter((s) => !known.has(s)) }));
          } catch {
            /* storage blocked: a list kept in memory was picked from this build */
          }
          for (const l of listeners) l();
        })
        .catch(() => {});
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(look);
    return () => cancel(id);
  }, [due, version, picks]);
  return gone.length ? picks.filter((s) => !gone.includes(s)).length : picks.length;
}
