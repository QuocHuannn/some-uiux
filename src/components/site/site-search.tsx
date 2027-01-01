"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type Ref } from "react";
import { Icon } from "./icons";
import { explainFailure, retryable, useLazyPart, type Failure } from "./lazy-part";
import { Sheet } from "./sheet";

export interface SiteSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The search it opens with. */
  initialQuery?: string;
}

const load = retryable(() => import("./search-dialog").then((m) => m.SearchDialog));

/** Fetches the search's code before it is asked for: on a pointer or focus in the header, where its button is. */
export const preloadSearch = () => void load().catch(() => {});

/**
 * The ⌘K / Ctrl+K search. Its sheet is a chunk of its own, fetched the first time it is wanted, so a page that is only
 * read does not pay for it. Until it is there this listens for the shortcut and opens a field that takes the
 * typing, which the search then starts with; if the code cannot be fetched, it says so and tries again.
 */
export function SiteSearch({ open, onOpenChange, initialQuery = "" }: SiteSearchProps) {
  const { View, failed, retry } = useLazyPart(load, open);
  const [typed, setTyped] = useState<string | null>(null);
  const change = useCallback(
    (next: boolean) => {
      // What was typed ahead belongs to this opening only.
      if (!next) setTyped(null);
      onOpenChange(next);
    },
    [onOpenChange],
  );

  useEffect(() => {
    if (View) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.defaultPrevented) return;
      e.preventDefault();
      if (!open) retry();
      change(!open);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [View, open, change, retry]);

  const query = typed ?? initialQuery;
  if (View) return <View open={open} onOpenChange={change} initialQuery={query} />;
  return open ? (
    <SearchWaiting
      query={query}
      onQuery={setTyped}
      failed={failed}
      onRetry={retry}
      onClose={() => {
        retry();
        change(false);
      }}
    />
  ) : null;
}

/** The search while its code loads: the same sheet, with the field ready to type in. */
function SearchWaiting({ query, onQuery, failed, onRetry, onClose }: { query: string; onQuery: (q: string) => void; failed: Failure | null; onRetry: () => void; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const why = failed && explainFailure(failed, "Search", onRetry);
  return (
    <Sheet label="Search" className="site-seek" onClose={onClose}>
      <SearchField ref={input} value={query} onChange={onQuery} onClose={onClose} />
      <div className="flex flex-col items-start gap-3 px-4 py-2 text-(--site-soft)">
        <p role="status">{why ? why.text : "Loading search…"}</p>
        {why && (
          <button
            type="button"
            className="site-btn"
            onClick={() => {
              why.act();
              input.current?.focus();
            }}
          >
            {why.label}
          </button>
        )}
      </div>
    </Sheet>
  );
}

/** The search's own row: the field and, on a screen without a keyboard, the way out. */
export function SearchField({ ref, value, onChange, onClose, onKeyDown, ...rest }: { ref?: Ref<HTMLInputElement>; value: string; onChange: (q: string) => void; onClose: () => void } & Omit<ComponentProps<"input">, "value" | "onChange" | "ref">) {
  return (
    <div className="site-ask">
      <Icon name="search" />
      <input
        ref={ref}
        data-first=""
        type="search"
        enterKeyHint="search"
        aria-label="Search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder="Name it, or say what it does"
        onChange={(e) => onChange(e.target.value)}
        {...rest}
        onKeyDown={(e) => {
          // A search field's own Escape only empties it; here it closes the search, as everywhere.
          if (e.key === "Escape" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onClose();
          } else onKeyDown?.(e);
        }}
      />
      <button type="button" className="site-ib" aria-label="Close the search" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
