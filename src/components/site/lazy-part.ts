"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";

/** An import shared by every caller; a failed one is tried again on the next call. */
export function retryable<T>(get: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () =>
    (pending ??= get().catch((e: unknown) => {
      pending = null;
      throw e;
    }));
}

/**
 * A component whose code is fetched once `wanted`. Unlike next/dynamic, a fetch that fails (offline, or a chunk a new
 * deploy removed) does not throw into the page, which would replace all of it with an error screen: it sets `failed`
 * for the caller to say so, and `retry` asks again. `load`: a stable function (see `retryable`).
 */
export function useLazyPart<P>(load: () => Promise<ComponentType<P>>, wanted: boolean): { View: ComponentType<P> | null; failed: boolean; retry: () => void } {
  // Held in an object: a component handed to setState directly would be called as an updater.
  const [part, setPart] = useState<{ View: ComponentType<P> } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted || part || failed) return;
    let live = true;
    load().then(
      (View) => live && setPart({ View }),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [load, wanted, part, failed]);
  const retry = useCallback(() => setFailed(false), []);
  return { View: part?.View ?? null, failed, retry };
}
