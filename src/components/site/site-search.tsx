"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { retryable, useLazyPart } from "./lazy-part";

export interface SiteSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The search it opens with. */
  initialQuery?: string;
}

const load = retryable(() => import("./search-dialog").then((m) => m.SearchDialog));

/** Fetches the palette's code before it is asked for: on a pointer or focus in the header, where its button is. */
export const preloadSearch = () => void load().catch(() => {});

/**
 * The ⌘K / Ctrl+K search. Its palette is a chunk of its own, fetched the first time it is wanted, so a page that is only
 * read does not pay for it. Until the palette is there this listens for the shortcut and opens a search box that takes
 * the typing, which the palette then starts with; if the code cannot be fetched, the box says so and tries again.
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

/** The search while its palette loads: the same box in the same place, with the field ready to type in. */
function SearchWaiting({ query, onQuery, failed, onRetry, onClose }: { query: string; onQuery: (q: string) => void; failed: boolean; onRetry: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    input.current?.focus();
    // Closing hands focus back to what opened it, before the palette (or nothing) takes over.
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label="Search the docs"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto mt-[12vh] w-[calc(100%-2rem)] max-w-[600px] overflow-hidden rounded-2xl border bg-popover p-0 text-[13.5px] text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] backdrop:bg-black/40 md:max-w-[880px] dark:[background:color-mix(in_srgb,var(--popover)_80%,#000)]"
    >
      <div className="flex h-12 items-center gap-2.5 border-b px-4 [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="7" cy="7" r="4.25" />
          <path d="M10.5 10.5l3 3" />
        </svg>
        <input
          ref={input}
          aria-label="Search the docs"
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder="Search by name or by what you need…"
          onChange={(e) => onQuery(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="flex h-[min(416px,calc(55vh+36px))] flex-col items-center justify-center gap-3 px-6 text-center text-[13px] text-muted-foreground">
        <p role="status">{failed ? "Search could not load. Check your connection, then try again." : "Loading search…"}</p>
        {failed && (
          <Button
            variant="secondary"
            size="sm"
            className="pointer-coarse:h-11"
            onClick={() => {
              onRetry();
              input.current?.focus();
            }}
          >
            Try again
          </Button>
        )}
      </div>
    </dialog>
  );
}
