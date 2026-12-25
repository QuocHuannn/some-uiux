"use client";
/** @registry part-of="template-notary-office" */
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Moves focus once the state set in the same turn is on the page. `get` is read after that commit, so it finds what has
 * just been put there, however long the render took.
 */
export function useFocusAfter(): (get: () => HTMLElement | null | undefined) => void {
  const want = useRef<(() => HTMLElement | null | undefined) | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    want.current?.()?.focus({ preventScroll: true });
    want.current = null;
  }, [turn]);
  return useCallback((get) => {
    want.current = get;
    setTurn((n) => n + 1);
  }, []);
}
