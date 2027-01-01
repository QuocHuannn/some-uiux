"use client";

import { Suspense, useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

/** Hands over the address's query after hydration and on Back and Forward. */
function Reader({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  const apply = useEffectEvent(onChange);
  useEffect(() => apply(search), [search]);
  return null;
}

/**
 * What a visitor chose, kept in the address so a link brings it back. Empty in the server's HTML and the first render.
 * Render `reader` once; its own Suspense keeps the rest of the page in the static HTML.
 */
export function useUrlQuery(): { query: URLSearchParams; set: (name: string, value: string | undefined) => void; /** Several at once. */ change: (values: Record<string, string | undefined>) => void; /** The address has been read. */ read: boolean; reader: ReactNode } {
  const [search, setSearch] = useState("");
  const [read, setRead] = useState(false);
  const query = new URLSearchParams(search);
  const change = (values: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search);
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    const s = next.toString();
    setSearch(s);
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}${window.location.hash}`);
  };
  return {
    query,
    set: (name, value) => change({ [name]: value }),
    change,
    read,
    reader: (
      <Suspense fallback={null}>
        <Reader
          onChange={(s) => {
            setSearch(s);
            setRead(true);
          }}
        />
      </Suspense>
    ),
  };
}
