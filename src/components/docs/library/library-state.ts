"use client";

import { useSyncExternalStore } from "react";
import { failureOf, retryable, type Failure } from "@/components/site/lazy-part";
import type { SearchEntry } from "@/components/site/search-index";
import { HUES, MOVES, type LibraryData, type Move } from "./library-types";

/*
 * What the library shows, outside React: the header's field, the rail and the wall read and change the same state. The
 * address is where it is kept (LibraryFrame reads it in and writes it back). Small on purpose: the header has it on every page.
 */
export interface LibraryState {
  q: string;
  /** /docs/gallery?section= and ?cat=: a part or a category by query, as links from before say it. */
  part: string;
  cat: string;
  isNew: boolean;
  moves: readonly Move[];
  hue: string;
  saved: boolean;
  /** Categories shown whole where the page shows some of each (?open=, from older links). */
  open: readonly string[];
  /** A theme preset the previews wear, or "compare" for both themes side by side. */
  look: string;
}
export const EMPTY: LibraryState = { q: "", part: "", cat: "", isNew: false, moves: [], hue: "", saved: false, open: [], look: "" };

let state = EMPTY;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
const tell = () => listeners.forEach((f) => f());

export const libraryState = () => state;
export function setLibrary(patch: Partial<LibraryState>) {
  state = { ...state, ...patch };
  tell();
}
export const useLibraryState = () => useSyncExternalStore(subscribe, libraryState, () => EMPTY);

const list = (v: string | null) => v?.split(",").filter(Boolean) ?? [];
/** An address as state. Unknown values are left out. `hash`: #gallery-<category>, as the old page's index linked. */
export function readQuery(search: string, hash = ""): LibraryState {
  const p = new URLSearchParams(search);
  const asked = list(p.get("motion"));
  return {
    q: p.get("q") ?? "",
    part: p.get("section") ?? "",
    cat: p.get("cat") ?? hash.match(/^#gallery-(?!results$|h-)([a-z-]+)$/)?.[1] ?? "",
    isNew: p.get("new") === "1",
    moves: MOVES.map((m) => m.id).filter((id) => asked.includes(id)),
    hue: HUES.find((h) => h.id === p.get("hue"))?.id ?? "",
    saved: p.get("saved") === "1",
    open: list(p.get("open")),
    look: p.get("compare") === "1" ? "compare" : (p.get("look") ?? ""),
  };
}
/** State as a query: "" or "?…". `place`: with the part and category, which a page of their own says by its path. `names`: read as names. */
export function queryOf(s: LibraryState, place = true, names = false): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (place && s.part) p.set("section", s.part);
  if (place && s.cat) p.set("cat", s.cat);
  if (s.isNew) p.set("new", "1");
  if (s.moves.length) p.set("motion", s.moves.join(","));
  if (s.hue) p.set("hue", s.hue);
  if (s.saved) p.set("saved", "1");
  if (place && s.open.length) p.set("open", s.open.join(","));
  if (s.look === "compare") p.set("compare", "1");
  else if (s.look) p.set("look", s.look);
  if (names) p.set("view", "names");
  const q = p.toString();
  return q ? `?${q}` : "";
}
export const isNarrowed = (s: LibraryState) => Boolean(s.q.trim() || s.isNew || s.moves.length || s.hue || s.saved);

/* ── The data, fetched when it is first needed and kept for the visit ── */

export interface Loaded {
  data: LibraryData | null;
  /** The site search's index, for words. */
  entries: SearchEntry[] | null;
  failed: Failure | null;
}
const NONE: Loaded = { data: null, entries: null, failed: null };
let loaded = NONE;
const got = (patch: Partial<Loaded>) => {
  loaded = { ...loaded, ...patch };
  tell();
};
let asking: Promise<void> | undefined;
let asked: Promise<void> | undefined;
/** Fetches what filtering needs, and with `words` what searching needs. Call it again after a failure to try again. */
const loadSearch = retryable(() => import("@/components/site/search-index"));
export function loadLibrary(words = false) {
  const failed = (e: unknown) => got({ failed: failureOf(e) });
  if (loaded.failed) got({ failed: null });
  if (!loaded.data)
    asking ??= fetch("/library.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: LibraryData) => got({ data }), failed)
      .finally(() => (asking = undefined));
  if (words && !loaded.entries)
    asked ??= loadSearch()
      .then((m) => m.loadSearchIndex())
      .then((i) => got({ entries: i.entries }), failed)
      .finally(() => (asked = undefined));
}
export const useLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => NONE);

/* ── Wall or list of names, remembered in this browser ── */

const VIEW = "su-library-view";
let names: boolean | undefined;
const readNames = () => {
  if (names === undefined)
    try {
      names = localStorage.getItem(VIEW) === "names";
    } catch {
      names = false;
    }
  return names;
};
/** An address that says ?view=names shows them for this visit; what this browser remembers stays. */
export function showNames() {
  if (names) return;
  names = true;
  tell();
}
export function setNames(on: boolean) {
  names = on;
  try {
    if (on) localStorage.setItem(VIEW, "names");
    else localStorage.removeItem(VIEW);
  } catch {
    /* not remembered */
  }
  tell();
}
export const useNames = () => useSyncExternalStore(subscribe, readNames, () => false);
