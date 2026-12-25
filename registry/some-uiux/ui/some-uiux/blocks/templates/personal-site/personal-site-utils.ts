/** @registry part-of="template-personal-site" */
import { dateText } from "@/lib/some-uiux/utils";
import type { Block, Entry, Kind, Site, Telling } from "./personal-site-data";

/* ── Marks in the text ── */

export type Inline = { text: string; em?: boolean; strong?: boolean; code?: boolean; href?: string } | { note: number };
const MARK = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[\^(\d+)\]|\[([^\]]+)\]\(([^)\s]+)\)/g;
export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    if (m[1]) out.push({ text: m[1], strong: true });
    else if (m[2]) out.push({ text: m[2], em: true });
    else if (m[3]) out.push({ text: m[3], code: true });
    else if (m[4]) out.push({ note: Number(m[4]) });
    else out.push({ text: m[5]!, href: m[6]! });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
/** The words alone, without marks or footnote numbers. */
export const plain = (text: string) =>
  inline(text)
    .map((p) => ("note" in p ? "" : p.text))
    .join("");

/** A block as words, for search and for counting. Code counts as words in search only. */
export function blockText(b: Block, code = true): string {
  if (typeof b === "string") return plain(b);
  if ("h" in b) return plain(b.h);
  if ("list" in b) return b.list.map(plain).join(" ");
  if ("quote" in b) return `${plain(b.quote)} ${b.by ?? ""}`.trim();
  return code ? b.code : "";
}

/* ── Length ── */

export const wordsOf = (e: Entry) => e.words ?? [e.line, ...(e.body ?? []).map((b) => blockText(b, false))].join(" ").split(/\s+/).filter(Boolean).length;
/** Minutes to read, at 230 words a minute. 0 for something that takes less than half a minute. */
export const minutesOf = (e: Entry) => Math.round(wordsOf(e) / 230);
export const lengthText = (e: Entry) => {
  const n = minutesOf(e);
  return n < 1 ? "a few seconds" : `${n} min`;
};

/* ── Finding ── */

/** Lower case, no accents, no quotes or apostrophes: "dont" typed on a phone finds what was written with care. */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f’‘'“”"]/g, "")
    .toLowerCase();
/** A word as it is looked for. A plural finds its singular too, since "bus" stands in "buses" but not the other way round. */
const stem = (word: string) => (word.length > 4 && /[a-z]s$/.test(word) && !/(ss|us|is)$/.test(word) ? word.replace(/(?<=(s|x|ch|sh))es$|s$/, "") : word);

export interface Filter {
  query: string;
  kind: Kind | "all";
  topic: string | null;
}
export interface Hit {
  entry: Entry;
  /** The words around the first match when it is not in the title. */
  snippet?: string;
}
const terms = (query: string) => fold(query).split(/\s+/).filter(Boolean).map(stem);

const TEXT = new WeakMap<Entry, string>();
/** Everything after the title, as one line. Kept, since it is asked for on every key. */
function restOf(e: Entry): string {
  let text = TEXT.get(e);
  if (text === undefined) TEXT.set(e, (text = [...(e.body ?? []).map((b) => blockText(b)), ...Object.values(e.notes ?? {}).map(plain)].join(" ").replace(/\s+/g, " ")));
  return text;
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** What else an entry can be found by: its year, its month and its topics, as whole words. */
const aboutOf = (e: Entry, topics: Site["topics"]) => [e.day.slice(0, 4), MONTHS[Number(e.day.slice(5, 7)) - 1]!, ...e.topics.flatMap((t) => [fold(t), ...fold(topics.find((x) => x.id === t)?.label ?? "").split(" ")]).map(stem)];

/** Entries in which every word of the query occurs, titles first, then newest. A year, a month or a topic counts as a word. */
export function find(entries: readonly Entry[], { query, kind, topic }: Filter, topics: Site["topics"] = []): Hit[] {
  const words = terms(query);
  const hits: (Hit & { rank: number })[] = [];
  for (const entry of entries) {
    if (kind !== "all" && entry.kind !== kind) continue;
    if (topic && !entry.topics.includes(topic)) continue;
    if (!words.length) {
      hits.push({ entry, rank: 0 });
      continue;
    }
    const line = fold(entry.line);
    const rest = restOf(entry);
    const folded = fold(rest);
    const about = aboutOf(entry, topics);
    if (!words.every((w) => line.includes(w) || folded.includes(w) || about.includes(w))) continue;
    const outside = words.filter((w) => !line.includes(w));
    const inText = outside.find((w) => folded.includes(w));
    hits.push({ entry, rank: outside.length ? (inText ? 1 : 2) : 0, snippet: inText && around(rest, inText) });
  }
  return hits.sort((a, b) => a.rank - b.rank || b.entry.day.localeCompare(a.entry.day));
}

/** About a dozen words around the first place `word` stands in. */
export function around(text: string, word: string): string {
  const parts = text.split(" ");
  let at = parts.findIndex((p) => fold(p).includes(word));
  if (at < 0) at = 0;
  const from = Math.max(0, at - 6);
  const to = Math.min(parts.length, at + 10);
  return `${from > 0 ? "… " : ""}${parts.slice(from, to).join(" ")}${to < parts.length ? " …" : ""}`;
}

/** The text cut where the words of the query stand, to mark them. */
export function marked(text: string, query: string): { text: string; hit: boolean }[] {
  const words = terms(query);
  if (!words.length) return [{ text, hit: false }];
  // Folding character by character keeps the places the same as in the text.
  const chars = [...text];
  const flat = chars.map(fold);
  const start: number[] = [];
  let joined = "";
  flat.forEach((f, i) => {
    for (let k = 0; k < f.length; k++) start.push(i);
    joined += f;
  });
  const on = new Array<boolean>(chars.length).fill(false);
  for (const w of words) for (let i = joined.indexOf(w); i >= 0; i = joined.indexOf(w, i + 1)) for (let k = start[i]!; k <= start[i + w.length - 1]!; k++) on[k] = true;
  const out: { text: string; hit: boolean }[] = [];
  chars.forEach((c, i) => {
    const last = out[out.length - 1];
    if (last && last.hit === on[i]) last.text += c;
    else out.push({ text: c, hit: on[i]! });
  });
  return out;
}

export function byYear<T extends { entry: Entry }>(hits: readonly T[]): { year: string; hits: T[] }[] {
  const out: { year: string; hits: T[] }[] = [];
  for (const h of [...hits].sort((a, b) => b.entry.day.localeCompare(a.entry.day))) {
    const year = h.entry.day.slice(0, 4);
    if (out[out.length - 1]?.year === year) out[out.length - 1]!.hits.push(h);
    else out.push({ year, hits: [h] });
  }
  return out;
}

/* ── Dates ── */

/** A plain day, the same whatever clock the reader is on. */
export const dayText = (day: string, locale: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => dateText(new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }), new Date(`${day}T12:00:00Z`));

/* ── Where the reader is: the part of the address after # ── */

export type Route = { at: "home" } | { at: "all" } | { at: "entry"; slug: string };
export const hashOf = (r: Route) => (r.at === "home" ? "#/" : r.at === "all" ? "#/all" : `#/${r.slug}`);
/** Null for a # that belongs to somebody else, such as a link to a section. */
export function routeOf(hash: string): Route | null {
  if (hash === "" || hash === "#" || hash === "#/") return { at: "home" };
  if (!hash.startsWith("#/")) return null;
  let slug = hash.slice(2);
  try {
    slug = decodeURIComponent(slug);
  } catch {
    // Not an address anybody made on purpose.
  }
  return slug === "all" ? { at: "all" } : { at: "entry", slug };
}

/** The introduction to show around an entry: the one that is chosen, if it has it, else the first that does. */
export const tellingWith = (site: Site, slug: string, chosen: Telling): Telling | null => [chosen, ...site.tellings].find((t) => t.parts.some((p) => typeof p !== "string" && p.open === slug)) ?? null;

/* ── The feed ── */

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inlineHtml = (text: string) =>
  inline(text)
    .map((p) => ("note" in p ? `<sup>${p.note}</sup>` : p.code ? `<code>${xml(p.text)}</code>` : p.strong ? `<strong>${xml(p.text)}</strong>` : p.em ? `<em>${xml(p.text)}</em>` : p.href ? `<a href="${xml(p.href)}">${xml(p.text)}</a>` : xml(p.text)))
    .join("");
const blockHtml = (b: Block): string =>
  typeof b === "string" ? `<p>${inlineHtml(b)}</p>` : "h" in b ? `<h2>${inlineHtml(b.h)}</h2>` : "list" in b ? `<ul>${b.list.map((l) => `<li>${inlineHtml(l)}</li>`).join("")}</ul>` : "quote" in b ? `<blockquote><p>${inlineHtml(b.quote)}</p>${b.by ? `<p>${xml(b.by)}</p>` : ""}</blockquote>` : `<pre><code>${xml(b.code)}</code></pre>`;

/**
 * The feed as RSS 2.0, with the whole text of the newest entries. Serve it at `site.feed` from a route or write it at
 * build time. Drafts stay out: a feed reader keeps what it got first.
 */
export function feedXml(site: Site, limit = 20): string {
  const items = site.entries
    .filter((e) => e.kind !== "draft")
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, limit);
  const item = (e: Entry) => {
    const url = `${site.address}/${hashOf({ at: "entry", slug: e.slug })}`;
    const notes = Object.entries(e.notes ?? {}).map(([n, t]) => `<p>${n}. ${inlineHtml(t)}</p>`);
    const html = [...(e.body ?? []).map(blockHtml), ...notes].join("");
    return `<item><title>${xml(e.line)}</title><link>${xml(url)}</link><guid isPermaLink="true">${xml(url)}</guid><pubDate>${new Date(`${e.day}T12:00:00Z`).toUTCString()}</pubDate><description>${xml(html)}</description></item>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(site.name)}</title><link>${xml(site.address)}</link><description>${xml(site.what)}</description><language>${site.locale.toLowerCase()}</language><atom:link href="${xml(site.feed)}" rel="self" type="application/rss+xml"/>${items.map(item).join("")}</channel></rss>`;
}
