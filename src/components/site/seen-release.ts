"use client";

import { useSyncExternalStore } from "react";

/**
 * The newest release this browser saw on What's new, and when: localStorage only. A visit compares against what the
 * visit before saw, kept for the tab's session, so a reload does not turn "since you were here" into "up to date".
 */
const KEY = "su-seen-release";
const SESSION = "su-seen-release-before";

export interface SeenRelease {
  version: string;
  /** YYYY-MM-DD, the visitor's day. */
  day: string;
}

function read(storage: "localStorage" | "sessionStorage", key: string): SeenRelease | null {
  try {
    const v: unknown = JSON.parse(window[storage].getItem(key) ?? "null");
    if (!v || typeof v !== "object" || !("version" in v) || !("day" in v) || typeof v.version !== "string" || typeof v.day !== "string") return null;
    // The day is printed as a date: anything that is not one would throw there.
    return /^\d{4}-\d{2}-\d{2}$/.test(v.day) && !Number.isNaN(Date.parse(`${v.day}T00:00:00Z`)) ? { version: v.version, day: v.day } : null;
  } catch {
    return null;
  }
}

let before: SeenRelease | null | undefined;

/** What the last visit saw; null on a first visit, in the server HTML and until hydrated. */
export function useSeenBefore(): SeenRelease | null {
  return useSyncExternalStore(
    () => () => {},
    () => (before === undefined ? (before = read("sessionStorage", SESSION) ?? read("localStorage", KEY)) : before),
    () => null,
  );
}

/** Notes that this visit saw `version`. */
export function markSeen(version: string) {
  try {
    const last = read("localStorage", KEY);
    if (last && !sessionStorage.getItem(SESSION)) sessionStorage.setItem(SESSION, JSON.stringify(last));
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    localStorage.setItem(KEY, JSON.stringify({ version, day } satisfies SeenRelease));
  } catch {
    /* storage blocked: every visit reads as a first one */
  }
}
