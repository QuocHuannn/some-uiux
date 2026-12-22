"use client";

import { createContext, useEffect, useState } from "react";
import { loadSearchIndex, type SearchIndex } from "./search-index";

/**
 * Opens the page's search (the docs shell and the 404 page provide it), for a "Search the docs" button in a page; a
 * query opens it with that search typed in.
 */
export const SearchOpener = createContext<((query?: string) => void) | null>(null);

/**
 * The search index once `enabled` (fetched on first use, then shared): null while it loads, and `failed` when it could
 * not; turning `enabled` on again after a failure tries again, showing it as loading meanwhile.
 */
export function useSearchIndex(enabled: boolean): { index: SearchIndex | null; failed: boolean } {
  const [state, setState] = useState<{ index: SearchIndex | null; failed: boolean }>({ index: null, failed: false });
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (enabled && state.failed) setState({ index: null, failed: false });
  }
  useEffect(() => {
    if (!enabled || state.index || state.failed) return;
    let live = true;
    loadSearchIndex().then(
      (index) => live && setState({ index, failed: false }),
      () => live && setState({ index: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [enabled, state.index, state.failed]);
  return state;
}
