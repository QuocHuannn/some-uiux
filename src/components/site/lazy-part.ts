"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";

/** Why code could not be fetched: no answer, or the site has a newer build and this page's files are gone. */
export type Failure = "offline" | "updated";

/** An import that failed for good. */
class PartError extends Error {
  constructor(readonly why: Failure) {
    super(why);
  }
}

/** The reason in what a `retryable` import threw. */
export const failureOf = (e: unknown): Failure => (e instanceof PartError ? e.why : "offline");

/** Asks for the file the import named: a 404 from a site that answers means a release took its place. */
async function reasonOf(e: unknown): Promise<Failure> {
  const file = /\/_next\/[^\s"'()]+/.exec(e instanceof Error ? e.message : String(e))?.[0];
  if (!file) return "offline";
  try {
    return (await fetch(file, { method: "HEAD", cache: "no-store" })).status === 404 ? "updated" : "offline";
  } catch {
    return "offline";
  }
}

/** Between a failed fetch and the second try, ms. */
const AGAIN = 300;

/** An import shared by every caller. A failed one is tried once more by itself, and again on the next call. */
export function retryable<T>(get: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | null = null;
  return () =>
    (pending ??= get()
      .catch(async (e: unknown) => {
        if ((await reasonOf(e)) === "updated") throw new PartError("updated");
        await new Promise((r) => setTimeout(r, AGAIN));
        return get();
      })
      .catch((e: unknown) => {
        pending = null;
        throw e;
      }));
}

/** What a place whose part could not load says, and what its button does. `what`: "Search", "The code". */
export function explainFailure(why: Failure, what: string, retry: () => void): { text: string; label: string; act: () => void } {
  return why === "updated"
    ? { text: "The site was updated while this page was open. Reload the page to go on.", label: "Reload", act: () => window.location.reload() }
    : { text: `${what} could not load. Check your connection, then try again.`, label: "Try again", act: retry };
}

/**
 * A component whose code is fetched once `wanted`. Unlike next/dynamic, a fetch that fails (offline, or a chunk a new
 * deploy removed) does not throw into the page, which would replace all of it with an error screen: it sets `failed` to
 * the reason for the caller to say so (explainFailure), and `retry` asks again. `load`: a stable function (see `retryable`).
 */
export function useLazyPart<P>(load: () => Promise<ComponentType<P>>, wanted: boolean): { View: ComponentType<P> | null; failed: Failure | null; retry: () => void } {
  // Held in an object: a component handed to setState directly would be called as an updater.
  const [part, setPart] = useState<{ View: ComponentType<P> } | null>(null);
  const [failed, setFailed] = useState<Failure | null>(null);
  useEffect(() => {
    if (!wanted || part || failed) return;
    let live = true;
    load().then(
      (View) => live && setPart({ View }),
      (e: unknown) => live && setFailed(failureOf(e)),
    );
    return () => {
      live = false;
    };
  }, [load, wanted, part, failed]);
  const retry = useCallback(() => setFailed(null), []);
  return { View: part?.View ?? null, failed, retry };
}
