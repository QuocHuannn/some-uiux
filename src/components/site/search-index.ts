/**
 * The site search, client side: the index's shape, loading it, and ranking it. The index itself is a static JSON file
 * (src/app/search-index.json/route.ts, written at build time), fetched the first time search opens, so no page carries
 * it in its HTML. Nothing here imports the content index, so it stays out of the client bundle.
 */

import type { Ground } from "./thing";

/** One result: a docs page, or a category ("group/<name>"). */
export interface SearchEntry {
  /** The path under /docs/: a page slug, or "group/<name>" for a category. Also the result's id. */
  slug: string;
  /** Where the result leads when it is not a /docs/ page (the search's "Go to" entries: /flows, /sponsor…). */
  href?: string;
  title: string;
  section: string;
  category: string;
  description: string;
  /** What it is used for, then the titles of its variants and examples. */
  keywords: string[];
  /** How many of `keywords`, from the start, say what it is used for (the rest are variant and example titles). */
  uses?: number;
  isNew?: boolean;
  /** The page whose gallery picture previews it (/thumbs/<picture>/0-<theme>.jpg in deployed builds): its own, or a category's first page. */
  picture?: string;
  /** A category's first pages that have a picture (up to four), for the preview's mosaic. */
  pictures?: string[];
  /** Its own ground, where it has a picture: what a picture of it is laid on. */
  ground?: Ground;
  /** The registry item the page installs (⌘C copies its install command; it also has an agent prompt for ⌘⇧C). */
  install?: string;
  /** A category page; `description` then says how many pages it holds. */
  group?: boolean;
  /** A kind of template: a website or an app. */
  side?: "site" | "app";
  /** A category's page count and first page titles. */
  count?: number;
  titles?: string[];
}

export interface SearchIndex {
  entries: SearchEntry[];
  /** Result groups, in sidebar order. */
  groups: string[];
  /** The newest release, whose pages carry `isNew`. */
  release?: string;
}

export const SEARCH_INDEX_URL = "/search-index.json";

let pending: Promise<SearchIndex> | null = null;

/** The index, fetched once per page load and shared by every search box; a failed fetch is retried on the next call. */
export function loadSearchIndex(): Promise<SearchIndex> {
  pending ??= fetch(SEARCH_INDEX_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`search index: ${r.status}`);
      return r.json() as Promise<SearchIndex>;
    })
    .catch((e: unknown) => {
      pending = null;
      throw e;
    });
  return pending;
}

/** Lowercase words: "Sign-in page" → ["sign", "in", "page"]. A plural "s" is dropped from longer words, so "tables" finds "table". */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
}

/** Whether a query word matches a word of the text: the whole word, or its start once the query word has 3+ letters. */
const hits = (q: string, ws: string[]) => ws.some((w) => w === q || (q.length > 2 && w.startsWith(q)));

/**
 * Other words for the same thing, nearest first, for a search that finds next to nothing: people say "navbar" and "popup"
 * where the library says Site Header and Popover. As `words()` makes them: lowercase, without a plural "s".
 */
const ALSO: Record<string, string[]> = {
  navbar: ["header", "navigation"],
  topbar: ["header"],
  hamburger: ["menu", "header"],
  popup: ["popover", "dialog"],
  snackbar: ["toast"],
  textbox: ["input"],
  dropzone: ["uploader", "upload"],
  datepicker: ["date"],
  treeview: ["tree"],
  searchbar: ["search"],
  cmdk: ["command"],
  palette: ["menu"],
  wysiwyg: ["editor"],
  rich: ["editor"],
  switcher: ["toggle"],
  register: ["auth"],
  login: ["auth"],
  animated: ["animation"],
  animate: ["animation"],
  moving: ["animation"],
  headline: ["heading", "text"],
  title: ["heading", "text"],
};
/** The plain part that an everyday word means, by its page: it comes first, before the special ones that hold the word. */
const PLAIN: Record<string, string> = {
  modal: "dialog",
  popup: "popover",
  datepicker: "date-picker",
  loading: "spinner",
  loader: "spinner",
  textbox: "input",
  toggle: "switch",
  notification: "toast",
  table: "data-table",
  form: "form-field",
};
/** Fewer results than this are few enough to look under the other words too. */
const FEW = 4;

/** Small words that need not match on their own ("sign in", "chat with files"); they still count inside a phrase. */
const STOP: Record<string, true> = { a: true, an: true, and: true, as: true, at: true, by: true, for: true, in: true, into: true, of: true, on: true, or: true, the: true, to: true, up: true, with: true };

/** `phrase` (as words) appears in `ws` in order, the last word as a prefix: "sign in" is in "sign in to a console". */
function hasPhrase(ws: string[], phrase: string[]) {
  outer: for (let i = 0; i + phrase.length <= ws.length; i++) {
    for (let j = 0; j < phrase.length; j++) {
      const w = ws[i + j];
      const last = j === phrase.length - 1;
      if (!(w === phrase[j] || (last && w.startsWith(phrase[j])))) continue outer;
    }
    return true;
  }
  return false;
}

interface Prepared {
  entry: SearchEntry;
  order: number;
  title: string[];
  /** Used for, variants, examples, the category and section: what the page is for, in few words. */
  tags: string[][];
  body: string[];
}

const prepared = new WeakMap<SearchEntry[], Prepared[]>();

function prepare(entries: SearchEntry[]): Prepared[] {
  let out = prepared.get(entries);
  if (!out) {
    out = entries.map((entry, order) => ({
      entry,
      order,
      title: words(entry.title),
      tags: [...entry.keywords, entry.category, entry.section].map(words),
      body: words(entry.description),
    }));
    prepared.set(entries, out);
  }
  return out;
}

/**
 * Ranks the index for a query, best first. Every query word has to match somewhere (title, what it is used for, its
 * variants and examples, its category, its description). The title counts most: the exact title, then a title that
 * starts with the query, then the query inside the title, then the query among what the page is used for, then single
 * words; a shorter title wins a tie, then sidebar order. An everyday word has its plain part first (PLAIN), and a query that finds nothing is tried again as it was
 * probably meant. "composer" puts Chat Composer before a page that only mentions
 * a composer, "sign in" puts Auth before Signature Pad. When that finds next to nothing, what ALSO finds follows it.
 */
export function rankEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  let q = words(query);
  let found = rank(entries, q);
  if (!found.length && !q.some((w) => ALSO[w])) {
    q = spelled(entries, q);
    found = rank(entries, q);
    if (!found.length) found = most(entries, q);
  }
  const plain = q.length === 1 && PLAIN[q[0]] ? entries.find((e) => e.slug === PLAIN[q[0]]) : undefined;
  if (plain) found = [plain, ...found.filter((e) => e !== plain)];
  if (found.length >= FEW || !q.some((w) => ALSO[w])) return found;
  const more = new Set(found);
  // Each other word in turn, in place of the one that was typed.
  for (let i = 0; i < 2; i++) for (const e of rank(entries, q.map((w) => ALSO[w]?.[Math.min(i, ALSO[w].length - 1)] ?? w))) more.add(e);
  return [...more];
}

/** The query with each word the library does not know as the nearest one it does ("calender", "bord"); without one it is left out. */
function spelled(entries: SearchEntry[], q: string[]): string[] {
  const known = new Map<string, number>();
  for (const p of prepare(entries)) {
    for (const w of p.title) known.set(w, (known.get(w) ?? 0) + 3);
    for (const t of p.tags) for (const w of t) known.set(w, (known.get(w) ?? 0) + 1);
  }
  const all = [...known.keys()];
  return q.flatMap((w) => {
    if (STOP[w] || hits(w, all)) return w;
    const max = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
    let best: string | undefined;
    let cost = max + 1;
    for (const [k, n] of known) {
      const d = k[0] === w[0] ? distance(w, k, max) : max + 1;
      // Of two words equally near, the one that more pages use.
      if (d < cost || (d === cost && best && n > known.get(best)!)) [best, cost] = [k, d];
    }
    return best ?? [];
  });
}

/** For words that no page holds together: the pages that hold the most of them, named ones first. */
function most(entries: SearchEntry[], q: string[]): SearchEntry[] {
  const held = new Map<SearchEntry, number>();
  for (const w of q) if (!STOP[w]) for (const e of rank(entries, [w])) held.set(e, (held.get(e) ?? 0) + (hits(w, words(e.title)) ? 1.5 : 1));
  const top = Math.max(0, ...held.values());
  return [...held].filter(([, n]) => n > top - 1).sort((a, b) => b[1] - a[1]).map(([e]) => e);
}

function rank(entries: SearchEntry[], q: string[]): SearchEntry[] {
  if (!q.length) return [];
  const must = q.filter((w) => !STOP[w]);
  const phrase = q.join(" ");
  const scored: { p: Prepared; score: number }[] = [];
  for (const p of prepare(entries)) {
    let score = 0;
    let all = true;
    for (const w of must.length ? must : q) {
      if (hits(w, p.title)) score += 60;
      else if (p.tags.some((t) => hits(w, t))) score += 25;
      else if (hits(w, p.body)) score += 6;
      else {
        all = false;
        break;
      }
    }
    if (!all) continue;
    const title = p.title.join(" ");
    // How many of the things it is used for name the query: a page made for it names it more than once.
    const tagged = p.tags.filter((t) => hasPhrase(t, q)).length;
    if (title === phrase) score += 1000;
    else if (title.startsWith(phrase)) score += 700;
    else if (hasPhrase(p.title, q)) score += 550;
    else if (tagged) score += (p.tags.some((t) => t.join(" ") === phrase) ? 400 : 300) + 40 * (tagged - 1);
    // A category's description only lists page titles: it earns nothing from them.
    else if (q.length > 1 && !p.entry.group && hasPhrase(p.body, q)) score += 80;
    // Categories rank with the pages that share their name, just behind them.
    if (p.entry.group) score -= 5;
    scored.push({ p, score: score - p.title.length });
  }
  return scored.sort((a, b) => b.score - a.score || a.p.entry.title.length - b.p.entry.title.length || a.p.order - b.p.order).map((s) => s.p.entry);
}

/* ── Why a result matched ── */

/** The text that made a result match, with the matched words marked (character ranges into `text`). */
export interface MatchReason {
  /** "Used for", "Example", "Category" or "Description". */
  label: string;
  text: string;
  ranges: [number, number][];
}

/** Each word of `text` that a query word matches, as character ranges ("Set an approval policy", ["approval"] → [[7, 15]]). */
function markWords(text: string, q: string[]): [number, number][] {
  const out: [number, number][] = [];
  for (const m of text.matchAll(/[A-Za-z0-9]+/g)) {
    const [w] = words(m[0]);
    if (w && q.some((x) => w === x || (x.length > 2 && w.startsWith(x)))) out.push([m.index, m.index + m[0].length]);
  }
  return out;
}

/**
 * Why `entry` matched `query`, for a line under the result: nothing when its name holds every word (the name's own
 * highlight says it), else the "used for" phrase, example title or category that holds the most query words, else the
 * stretch of the description around the first matched word.
 */
export function matchReason(entry: SearchEntry, query: string): MatchReason | undefined {
  const all = words(query);
  const q = all.filter((w) => !STOP[w]).length ? all.filter((w) => !STOP[w]) : all;
  if (!q.length) return undefined;
  const title = words(entry.title);
  if (q.every((w) => hits(w, title))) return undefined;
  let best: MatchReason | undefined;
  let bestHits = 0;
  const uses = entry.uses ?? entry.keywords.length;
  const candidates: [string, string][] = [...entry.keywords.map((k, i): [string, string] => [i < uses ? "Used for" : "Example", k]), ["Category", entry.category]];
  for (const [label, text] of candidates) {
    if (!text) continue;
    const ws = words(text);
    const n = q.filter((w) => hits(w, ws)).length + (hasPhrase(ws, all) ? 0.5 : 0);
    if (n > bestHits) {
      bestHits = n;
      best = { label, text, ranges: markWords(text, q) };
    }
  }
  if (best) return best;
  const marks = markWords(entry.description, q);
  if (!marks.length) return undefined;
  // About 90 characters around the first match, cut at word edges.
  const at = marks[0][0];
  let start = Math.max(0, at - 30);
  if (start > 0) start = entry.description.indexOf(" ", start) + 1 || start;
  let end = Math.min(entry.description.length, start + 90);
  if (end < entry.description.length) end = entry.description.lastIndexOf(" ", end) > at ? entry.description.lastIndexOf(" ", end) : end;
  const lead = start > 0 ? "…" : "";
  const text = `${lead}${entry.description.slice(start, end)}${end < entry.description.length ? "…" : ""}`;
  return { label: "Description", text, ranges: marks.filter(([a, b]) => a >= start && b <= end).map(([a, b]) => [a - start + lead.length, b - start + lead.length]) };
}

/* ── A missing page's close matches ── */

/** Edit distance with adjacent swaps, stopping once it passes `max` (then max + 1). */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      cur.push(d);
      low = Math.min(low, d);
    }
    if (low > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Pages a missing path most likely meant, best first, or none: only pages whose name holds every word of the path's last
 * part as a whole word, or one of whose uses holds them as a phrase of two words or more ("/docs/approval-policy",
 * "/sign-in"), or whose name is the path with a typo ("/docs/chat-composr" → Chat Composer: one slip in a word of 5 to 6
 * letters, two from 7, two letters swapped in a word of 4). A word that only shows up in a description or a long
 * sentence, or only starts a word of a name ("sign" in Signal Lines), is not enough.
 */
export function closeMatches(entries: SearchEntry[], path: string, limit = 3): SearchEntry[] {
  const last = (() => {
    try {
      return decodeURIComponent(path.replace(/\/+$/, "").split("/").pop() ?? "");
    } catch {
      return "";
    }
  })();
  const all = words(last);
  const q = all.filter((w) => !STOP[w]);
  if (!q.length || q.every((w) => w.length < 3)) return [];
  const prep = new Map(prepare(entries).map((p) => [p.entry, p]));
  const named = rankEntries(entries, all.join(" ")).filter((e) => {
    const p = prep.get(e)!;
    return q.every((w) => p.title.includes(w)) || (all.length > 1 && p.tags.some((t) => hasPhrase(t, all)));
  });
  if (named.length) return named.slice(0, limit);
  const sorted = (s: string) => [...s].sort().join("");
  const typo: { entry: SearchEntry; cost: number }[] = [];
  for (const p of prep.values()) {
    let cost = 0;
    for (const w of q) {
      const max = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
      let best = max + 1;
      for (const t of p.title) {
        // A 4-letter word may only have two letters swapped: one other slip turns "nope" into "node".
        const d = t === w ? 0 : w.length === 4 && sorted(t) !== sorted(w) ? max + 1 : distance(w, t, max);
        best = Math.min(best, d);
      }
      if (best > max) {
        cost = -1;
        break;
      }
      cost += best;
    }
    if (cost >= 0) typo.push({ entry: p.entry, cost: cost + (p.entry.group ? 0.5 : 0) + Math.abs(p.title.length - q.length) * 0.1 });
  }
  return typo
    .sort((a, b) => a.cost - b.cost)
    .slice(0, limit)
    .map((t) => t.entry);
}
