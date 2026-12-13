/** @registry part-of="citations" */
/** Pure parts of Citations: merging sources, splitting a quote around the matched passage, source glyph and domain. */

export type CitationKind = "web" | "file" | "note" | "code";

export interface CitationSource {
  id: string;
  title: string;
  kind?: CitationKind;
  url?: string;
  file?: string;
  /** Page of `file` (1-based). */
  page?: number;
  /** The passage the answer leans on. Shown in the source's card. */
  quote?: string;
  /** The words of `quote` to mark, as written in the quote. */
  match?: string | string[];
}

/** The kind of a source: what it says, or web for a URL, file for a file, note otherwise. */
export const kindOf = (s: CitationSource): CitationKind => s.kind ?? (s.url ? "web" : s.file ? "file" : "note");

/** "status.example" from a URL; the input back when it is not one. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** The line under a source's title: its host, or its file and page. */
export function whereOf(s: CitationSource): string {
  if (s.url) return hostOf(s.url);
  if (s.file) return s.page ? `${s.file} · p. ${s.page}` : s.file;
  return "";
}

/** What opening a source reports, for sources that have no URL to go to. */
export const openedLabel = (s: CitationSource) => `Opened ${s.file ?? s.title}${s.file && s.page ? `, p. ${s.page}` : ""}`;

const mergeKey = (s: CitationSource) => (s.url ? `u:${s.url}` : s.file ? `f:${s.file}#${s.page ?? ""}` : undefined);

/**
 * Sources that point at the same URL or the same page of a file are one source. `list` is the merged list in order;
 * `numberOf[i]` is the merged number (1-based) of the original source i + 1, so [3] in the text finds its row.
 */
export function mergeSources(sources: CitationSource[]): { list: CitationSource[]; numberOf: number[] } {
  const list: CitationSource[] = [];
  const seen = new Map<string, number>();
  const numberOf = sources.map((s) => {
    const key = mergeKey(s);
    const at = key ? seen.get(key) : undefined;
    if (at !== undefined) {
      const kept = list[at - 1];
      if (kept && !kept.quote && s.quote) list[at - 1] = { ...kept, quote: s.quote, match: s.match };
      return at;
    }
    list.push(s);
    if (key) seen.set(key, list.length);
    return list.length;
  });
  return { list, numberOf };
}

export interface QuotePart {
  text: string;
  marked: boolean;
}

/** `quote` cut into plain and marked parts; `match` (a string or several) is found case-insensitively. */
export function splitQuote(quote: string, match?: string | string[]): QuotePart[] {
  const needles = (Array.isArray(match) ? match : match ? [match] : []).filter(Boolean);
  if (!needles.length) return [{ text: quote, marked: false }];
  const low = quote.toLowerCase();
  const spans: [number, number][] = [];
  for (const n of needles) {
    const at = low.indexOf(n.toLowerCase());
    if (at >= 0) spans.push([at, at + n.length]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const parts: QuotePart[] = [];
  let pos = 0;
  for (const [a, b] of spans) {
    if (a < pos) continue;
    if (a > pos) parts.push({ text: quote.slice(pos, a), marked: false });
    parts.push({ text: quote.slice(a, b), marked: true });
    pos = b;
  }
  if (pos < quote.length) parts.push({ text: quote.slice(pos), marked: false });
  return parts;
}

/** A row of Knowledge Sources, as the item of that name lists it. */
export interface KnowledgeRow {
  id: string;
  title: string;
  url?: string;
  file?: string;
  page?: number;
  kind?: string;
  snippet?: string;
}

/** A Document Extract page, as the item of that name lists it. */
export interface ExtractPage {
  id?: string;
  file: string;
  page: number;
  title?: string;
  text?: string;
}

/** A Knowledge Sources row as a citable source. */
export function sourceFromKnowledge(row: KnowledgeRow): CitationSource {
  const kind: CitationKind = row.kind === "code" ? "code" : row.kind === "note" ? "note" : row.url ? "web" : row.file ? "file" : "note";
  return { id: row.id, title: row.title, kind, url: row.url, file: row.file, page: row.page, quote: row.snippet };
}

/** A Document Extract page as a citable source. */
export function sourceFromExtract(page: ExtractPage): CitationSource {
  return { id: page.id ?? `${page.file}#${page.page}`, title: page.title ?? page.file, kind: "file", file: page.file, page: page.page, quote: page.text };
}
