"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/site/icons";
import { libraryState, loadLibrary, setLibrary, useLibraryState } from "./library-state";

/** The first thing on the wall or in the list. */
const first = () => document.querySelector<HTMLElement>("#things [data-slug] > a, #things a[data-slug]");

/**
 * The header's search field on the library's pages: the wall answers while you type. "/" from anywhere gets to it, Escape
 * empties it, ↓ and Enter go on to the first thing found. ⌘K still opens the search over the whole site.
 */
export function LibraryFind({ label }: { label: string }) {
  const { q, part, cat } = useLibraryState();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable], dialog[open]") || !input.current?.offsetParent) return;
      e.preventDefault();
      input.current.select();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  // An older link (?cat=, ?section=) is at a category the path does not name.
  const said = part || cat ? "Search in this part" : label;
  const type = (value: string) => {
    loadLibrary(true);
    setLibrary({ q: value });
    if (window.scrollY) window.scrollTo(0, 0);
  };
  return (
    <div role="search" className="site-find lib-find" onClick={() => input.current?.focus()}>
      <Icon name="search" />
      <input
        ref={input}
        type="search"
        aria-label={said}
        aria-controls="things"
        placeholder={said}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={q}
        onFocus={() => loadLibrary(true)}
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && libraryState().q) {
            e.preventDefault();
            type("");
          } else if (e.key === "ArrowDown" || (e.key === "Enter" && !e.nativeEvent.isComposing)) {
            e.preventDefault();
            // Nothing here: the way to what the whole library has.
            (first() ?? document.querySelector<HTMLElement>("#things .lib-nothing a"))?.focus();
          }
        }}
      />
      {q ? (
        <button type="button" aria-label="Clear the search" className="site-ib" onClick={() => type("")}>
          <Icon name="close" />
        </button>
      ) : (
        <kbd className="site-kbd" aria-hidden="true">
          /
        </kbd>
      )}
    </div>
  );
}
