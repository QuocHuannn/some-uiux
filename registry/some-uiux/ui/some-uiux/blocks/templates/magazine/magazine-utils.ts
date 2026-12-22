/** @registry part-of="template-magazine" */
/** Reading time, search and kept places for the magazine page. No React in here. */
import type { Article, Block, Magazine, Plan } from "./magazine-data";

/** The words of a block without its marks. */
export function plain(b: Block): string {
  const text = "p" in b ? b.p : "h" in b ? b.h : "quote" in b ? b.quote : b.caption;
  return text.replace(/\[\^\d+\]/g, "").replace(/\*/g, "");
}

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Whole minutes for the article and its notes at an unhurried 210 words a minute. */
export function minutesOf(a: Article): number {
  const total = a.body.reduce((n, b) => n + words(plain(b)), 0) + (a.notes ?? []).reduce((n, t) => n + words(t), 0);
  return Math.max(1, Math.round(total / 210));
}

/** Inline pieces of a paragraph: text, emphasis and note marks, in order. */
export function inline(text: string): ({ text: string; em?: boolean } | { note: number })[] {
  return text
    .split(/(\*[^*]+\*|\[\^\d+\])/)
    .filter(Boolean)
    .map((part) => {
      const note = /^\[\^(\d+)\]$/.exec(part);
      if (note) return { note: Number(note[1]) };
      return part.startsWith("*") && part.endsWith("*") && part.length > 2 ? { text: part.slice(1, -1), em: true } : { text: part };
    });
}

/* ── Search ── */

/** Letters that carry their stroke inside, and the marks typesetting swaps for the ones on a keyboard. */
const PLAIN: Record<string, string> = { ł: "l", Ł: "l", ø: "o", Ø: "o", đ: "d", Đ: "d", ħ: "h", ı: "i", "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-", "‑": "-", "\u00a0": " " };

/** Lower case without accents, same length as the input, so a match can be marked in the original. */
export function flat(text: string): string {
  return Array.from(text, (ch) => {
    if (PLAIN[ch]) return PLAIN[ch];
    const base = ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return base.length === ch.length ? base : ch.toLowerCase().length === ch.length ? ch.toLowerCase() : ch;
  }).join("");
}

/** What to look for: each word without the punctuation round it. */
export const wordsOf = (query: string) =>
  flat(query.normalize("NFC"))
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);

/** Everything there is to read in an article under its standfirst, one string per block or note. */
const textsOf = (a: Article) => [...a.body.flatMap((b) => ("quote" in b && b.who ? [plain(b), b.who] : [plain(b)])), ...(a.notes ?? []).map((n) => plain({ p: n }))].map((t) => t.normalize("NFC"));

export interface Hit {
  article: Article;
  /** A stretch of body text around the first match, when title and standfirst do not have it. */
  snippet?: string;
}

/** Articles where every word is found: title first, then standfirst and names, then the text. Current issue first among equals. */
export function search(articles: Article[], query: string, section: string): Hit[] {
  const wanted = wordsOf(query);
  const pool = section ? articles.filter((a) => a.section === section) : articles;
  if (!wanted.length) return pool.map((article) => ({ article }));
  return pool
    .flatMap((article): (Hit & { score: number })[] => {
      const title = flat(article.title.normalize("NFC"));
      const top = flat(`${article.standfirst} ${article.by} ${article.credit ?? ""} ${article.section} ${(article.tags ?? []).join(" ")}`.normalize("NFC"));
      const body = textsOf(article);
      const all = `${title} ${top} ${flat(body.join(" "))}`;
      if (!wanted.every((w) => all.includes(w))) return [];
      const score = wanted.reduce((n, w) => n + (title.includes(w) ? 3 : top.includes(w) ? 2 : 1), 0);
      const shown = flat(`${article.title} ${article.standfirst} ${article.by}`.normalize("NFC"));
      const missing = wanted.find((w) => !shown.includes(w));
      let snippet: string | undefined;
      if (missing) {
        const block = body.find((t) => flat(t).includes(missing));
        if (block) {
          const at = flat(block).indexOf(missing);
          const from = at < 60 ? 0 : block.indexOf(" ", at - 60) + 1;
          const end = block.indexOf(" ", at + 90);
          snippet = `${from > 0 ? "…" : ""}${block.slice(from, end < 0 ? undefined : end)}${end < 0 ? "" : "…"}`;
        }
      }
      return [{ article, snippet, score }];
    })
    .sort((a, b) => b.score - a.score || b.article.issue - a.article.issue);
}

/** The text cut into plain and matching pieces. */
export function marked(original: string, query: string): { text: string; hit: boolean }[] {
  const text = original.normalize("NFC");
  const wanted = wordsOf(query);
  const low = flat(text);
  const on = new Array<boolean>(text.length).fill(false);
  for (const w of wanted) for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + w.length)) on.fill(true, i, i + w.length);
  const out: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.hit === on[i]) last.text += text[i];
    else out.push({ text: text[i]!, hit: on[i]! });
  }
  return out;
}

/* ── Kept places ── */

/** Where you let go of an article: the furthest block you read, how far into it, and that point as a share of the whole. */
export interface Place {
  block: number;
  part: number;
  share: number;
  done?: boolean;
}
export type Places = Record<string, Place>;

export function parsePlaces(text: string | null): Places {
  if (!text) return {};
  try {
    const v = JSON.parse(text) as unknown;
    if (!v || typeof v !== "object") return {};
    const unit = (n: number) => Math.min(1, Math.max(0, n));
    return Object.fromEntries(
      Object.entries(v as Places)
        .filter(([, p]) => p && Number.isFinite(p.block) && Number.isFinite(p.part) && Number.isFinite(p.share))
        .map(([id, p]) => [id, { block: Math.max(0, Math.floor(p.block)), part: unit(p.part), share: unit(p.share), ...(p.done === true ? { done: true } : null) }]),
    );
  } catch {
    return {};
  }
}

/** Started but not finished, and far enough in to be worth going back to. */
export const isOpen = (p: Place | undefined): p is Place => !!p && !p.done && p.share > 0.05;

/** The heading a block sits under, or null above the first one. */
export function headingOf(a: Article, block: number): string | null {
  for (let i = Math.min(block, a.body.length - 1); i >= 0; i--) {
    const b = a.body[i]!;
    if ("h" in b) return b.h;
  }
  return null;
}

/* ── Money ── */

export function money(value: number, m: Pick<Magazine, "locale" | "currency">): string {
  const whole = Number.isInteger(value);
  return new Intl.NumberFormat(m.locale, { style: "currency", currency: m.currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(value);
}

/** A year of postage for a subscription, a quarter of it for one copy, nothing for files. */
export function postageOf(m: Magazine, plan: Plan, region: string): number {
  if (!plan.print) return 0;
  const year = m.postage.find((p) => p.id === region)?.price ?? 0;
  return plan.per === "once" ? Math.round(year * 25) / 100 : year;
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/* ── Position in the text ── */

/** What a block weighs on the rail: its words, and a figure as long as a look at it takes. */
const weight = (b: Block) => words(plain(b)) + ("figure" in b ? 40 : 4);

/** The point `part` of the way through a block, as a share of the whole article. */
export function shareAt(a: Article, block: number, part: number): number {
  let before = 0;
  let total = 0;
  a.body.forEach((b, i) => {
    const w = weight(b);
    if (i < block) before += w;
    else if (i === block) before += w * Math.min(1, Math.max(0, part));
    total += w;
  });
  return total ? Math.min(1, before / total) : 0;
}

export const minutesLeft = (a: Article, p: Place) => Math.max(1, Math.ceil((1 - p.share) * minutesOf(a)));

/* ── Addresses ── */

export type View = { at: "front" } | { at: "read"; id: string; resume: boolean } | { at: "browse"; section: string; query: string } | { at: "subscribe" };

/** Reads the part of the address after "#", without the "#". Unknown addresses are the front. */
export function parseView(hash: string): View {
  const [path = "", params = ""] = hash.split("?");
  const [head, ...rest] = path.split("/");
  let tail = rest.join("/");
  try {
    tail = decodeURIComponent(tail);
  } catch {
    // A mangled address: taken as it is written, and it will match nothing.
  }
  if ((head === "read" || head === "resume") && tail) return { at: "read", id: tail, resume: head === "resume" };
  if (head === "browse") return { at: "browse", section: tail, query: new URLSearchParams(params).get("q") ?? "" };
  if (head === "subscribe") return { at: "subscribe" };
  return { at: "front" };
}

export const browseHref = (section: string, query = "") => `#browse${section ? `/${encodeURIComponent(section)}` : ""}${query ? `?${new URLSearchParams({ q: query })}` : ""}`;
