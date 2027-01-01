"use client";

import { useSyncExternalStore } from "react";
import { PACKAGE_MANAGERS, type PackageManager } from "@/components/ui/some-uiux/blocks/docs/docs-utils";

/** The package manager the reader picked: one choice for every command of the docs and the item pages, kept in the browser. */
const KEY = "su-pm";
const listeners = new Set<() => void>();
let chosen: PackageManager | undefined;
function current(): PackageManager {
  if (!chosen) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {
      /* storage blocked: npm */
    }
    chosen = PACKAGE_MANAGERS.find((p) => p === saved) ?? "npm";
  }
  return chosen;
}
export function choosePackageManager(pm: PackageManager) {
  chosen = pm;
  try {
    localStorage.setItem(KEY, pm);
  } catch {
    /* kept for this page only */
  }
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const usePackageManager = () => useSyncExternalStore(subscribe, current, () => "npm" as const);
