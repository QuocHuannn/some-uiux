import { rankEntries, type SearchEntry } from "@/components/site/search-index";
import type { LibraryState } from "./library-state";
import { HUES, MOVES, type LibraryData, type LibraryNav, type LibraryThing, type Part, type Place } from "./library-types";

/** Where an address is in the library: its own path says it, else ?cat= and ?section= of the page of everything. */
export function placeAt(nav: LibraryNav, pathname: string, s: LibraryState): { place: Place; part?: Part; byPath: boolean } | undefined {
  const group = pathname.match(/^\/docs\/group\/([^/]+)/)?.[1];
  const find = (id: string) => {
    for (const part of nav.parts) {
      if (part.id === id) return { place: part, part };
      const place = part.categories.find((c) => c.id === id);
      if (place) return { place, part };
    }
  };
  if (group) {
    const at = find(group);
    return at && { ...at, byPath: true };
  }
  const at = (s.cat && find(s.cat)) || (s.part && find(s.part));
  return at ? { ...at, byPath: false } : { place: nav.all, byPath: true };
}

/** What a search finds, best first: the site search's ranking, and what merely contains the letters when no word matches ("board" in Dashboard). */
export function search(q: string, entries: SearchEntry[], by: Map<string, LibraryThing>): LibraryThing[] {
  const things = (list: SearchEntry[]) => list.flatMap((e) => (!e.group && by.get(e.slug)) || []);
  const found = things(rankEntries(entries, q));
  if (found.length) return found;
  // One or two letters are the start of a word of a name, or nothing.
  if (q.length < 3) return things(entries.filter((e) => e.title.toLowerCase().split(/[^a-z0-9]+/).some((w) => w.startsWith(q.toLowerCase()))));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rank = (e: SearchEntry) => {
    const title = e.title.toLowerCase();
    if (title.startsWith(words.join(" "))) return 0;
    if (words.every((w) => title.includes(w))) return 1;
    if (e.keywords.some((k) => k.toLowerCase().includes(words.join(" ")))) return 2;
    const all = [e.title, e.description, e.category, e.section, ...e.keywords].join(" ").toLowerCase();
    return words.every((w) => all.includes(w)) ? 3 : 4;
  };
  return things(
    entries
      .map((e) => ({ e, r: rank(e) }))
      .filter((x) => x.r < 4)
      .sort((a, b) => a.r - b.r)
      .map((x) => x.e),
  );
}

const sameHue = (t: LibraryThing, hue: string, theme: "light" | "dark") => {
  const [h, v] = t.ground[theme === "dark" ? "d" : "l"];
  const want = HUES.find((x) => x.id === hue)!.hue;
  return want < 0 ? v < 0.12 : v >= 0.2 && Math.abs(((h - want + 540) % 360) - 180) <= 20;
};

export interface Results {
  /** What is on the wall: everything that passes, in the place the address names. */
  list: LibraryThing[];
  /** How many pass in each category and part ("" everywhere). */
  counts: Map<string, number>;
  /** What each filter would show under the others: new, then the MOVES. */
  has: number[];
  /** How many of them are picked. */
  picked: number;
  /** The colours there are under the other filters. */
  hues: Set<string>;
}

/** One pass over the library for everything the page says about a filter. */
export function results(data: LibraryData, entries: SearchEntry[] | null, nav: LibraryNav, place: Place, part: Part | undefined, s: LibraryState, picks: readonly string[], theme: "light" | "dark"): Results {
  const q = s.q.trim();
  const ids = place.id === "" ? undefined : place.id === part?.id ? part.categories.map((c) => c.id) : [place.id];
  const here = ids && new Set(ids.flatMap((id) => data.items[id]));
  const at = new Map(data.things.map((t, i) => [t, i]));
  const pool = q && entries ? search(q, entries, new Map(data.things.map((t) => [t.slug, t]))) : here ? [...new Set([...here].map((i) => data.things[i]))] : data.things;
  const rest = q || !here ? [] : data.things;
  const picked = new Set(picks);
  const tags = s.moves.map((m) => MOVES.find((x) => x.id === m)!.tag);
  const passing = new Set<number>();
  const list: LibraryThing[] = [];
  const has = [0, ...MOVES.map(() => 0)];
  const hues = new Set<string>();
  let mineToo = 0;
  for (const t of new Set([...pool, ...rest])) {
    const kept = picked.has(t.slug);
    const i = at.get(t)!;
    const mine = !here || here.has(i);
    const fresh = !s.isNew || t.isNew;
    const moves = !tags.length || tags.some((m) => t.moves?.includes(m));
    const colour = !s.hue || sameHue(t, s.hue, theme);
    if (mine && colour && moves && fresh && kept) mineToo++;
    if (s.saved && !kept) continue;
    if (mine && colour && moves && t.isNew) has[0]++;
    if (mine && colour && fresh) MOVES.forEach((m, k) => t.moves?.includes(m.tag) && has[k + 1]++);
    if (mine && moves && fresh) for (const h of HUES) if (!hues.has(h.id) && sameHue(t, h.id, theme)) hues.add(h.id);
    if (!(colour && moves && fresh)) continue;
    passing.add(i);
    if (mine) list.push(t);
  }
  const counts = new Map([["", passing.size]]);
  for (const p of nav.parts) {
    const seen = new Set<number>();
    for (const c of p.categories) {
      const mine = data.items[c.id].filter((i) => passing.has(i));
      counts.set(c.id, mine.length);
      mine.forEach((i) => seen.add(i));
    }
    counts.set(p.id, seen.size);
  }
  return { list, counts, has, picked: mineToo, hues };
}
