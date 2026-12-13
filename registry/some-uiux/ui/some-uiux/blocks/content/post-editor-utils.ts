import type { MediaAsset } from "./media-library-utils";
import type { PostStatus } from "./content-table-utils";

export type { PostStatus } from "./content-table-utils";

export interface PostDraft {
  title: string;
  slug: string;
  description: string;
  /** Markdown. */
  body: string;
  tags: string[];
  /** A Media library asset, or null. */
  cover: MediaAsset | null;
  /** Epoch ms, or null for "when I press Publish". */
  scheduledAt: number | null;
}

export type SaveState = "idle" | "saving" | "saved" | "error";

export type WritingAction = "rewrite" | "shorten" | "continue" | (string & {});

/** The model call of the assistant: for a rewrite return the whole new text. */
export type RespondFn = (
  message: string,
  context: { selection: string; action?: WritingAction; signal: AbortSignal },
) => string | Promise<string> | AsyncIterable<string>;

export interface WritingSuggestion {
  id: string;
  label: string;
  action?: WritingAction;
  prompt?: string;
}

export const DEFAULT_SUGGESTIONS: WritingSuggestion[] = [
  { id: "rewrite", label: "Rewrite", action: "rewrite" },
  { id: "shorten", label: "Shorten", action: "shorten" },
  { id: "continue", label: "Continue", action: "continue", prompt: "Continue writing" },
];

export type AiCommand = "continue" | "summarise" | "tone" | "translate";
export const AI_COMMANDS: { id: AiCommand; label: string; hint: string }[] = [
  { id: "continue", label: "Continue writing", hint: "Pick up where the post stops" },
  { id: "summarise", label: "Summarise", hint: "A short summary of the post" },
  { id: "tone", label: "Change tone", hint: "Rewrite it warmer and plainer" },
  { id: "translate", label: "Translate", hint: "Into another language" },
];

/* ── Words, slugs, time ── */

export const wordCount = (md: string) => (md.replace(/[#>*_\-`[\]()!]/g, " ").match(/\S+/g) ?? []).length;
export const readMinutes = (words: number) => Math.max(1, Math.round(words / 200));
export const countLine = (md: string) => {
  const n = wordCount(md);
  return n === 0 ? "0 words" : `${n} ${n === 1 ? "word" : "words"} · ${readMinutes(n)} min read`;
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

/** "2m ago", "just now". */
export function ago(ts: number, now: number): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}

/** What stops Publish: the first thing that is missing, or null. */
export function publishBlocker(d: PostDraft): string | null {
  if (!d.title.trim()) return "Add a title";
  if (!d.slug.trim()) return "Add a slug";
  if (!d.body.trim()) return "Write something";
  return null;
}

export function publishLabel(status: PostStatus, scheduledAt: number | null): string {
  if (status === "published") return "Update";
  return scheduledAt ? "Schedule" : "Publish";
}

/* ── Markdown to HTML and back ── */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(s: string): string {
  let out = esc(s);
  out = out.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g, (m, bang: string, text: string, href: string) => (bang ? m : /^(https?:|mailto:|\/(?!\/)|#)/i.test(href) ? `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>` : text));
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  return out;
}

export interface Mark {
  kind: "long" | "repeat";
  id: string;
  text: string;
  reason: string;
  fixLabel: string;
  /** The replacement for `text` inside the paragraph it was found in. */
  replacement: string;
}

const SENTENCE = /[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g;

/** Sentences over 32 words and words written twice, in plain paragraphs. */
export function findMarks(md: string): Mark[] {
  const marks: Mark[] = [];
  md.split(/\n{2,}/).forEach((block, bi) => {
    if (/^(#|>|-\s|\d+\.\s)/.test(block) || /[[*`]/.test(block)) return;
    const sentences = block.match(SENTENCE) ?? [];
    sentences.forEach((raw, si) => {
      const text = raw.trim();
      const words = text.split(/\s+/);
      if (words.length > 32) {
        const split = text.match(/,\s+(and|but|which|so)\s/i);
        const at = split?.index ?? -1;
        const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
        marks.push({
          kind: "long",
          id: `long:${bi}-${si}`,
          text,
          reason: `This sentence has ${words.length} words. Readers lose the thread after about 30.`,
          fixLabel: at > 0 ? `Split before “${split![1]}”` : "",
          replacement: at > 0 ? `${text.slice(0, at)}. ${cap(text.slice(at + 1).trimStart())}` : text,
        });
      }
      const dup = text.match(/\b([A-Za-z']{2,})\s+\1\b/i);
      if (dup) marks.push({ kind: "repeat", id: `repeat:${bi}-${si}`, text: dup[0], reason: `“${dup[1]}” is written twice.`, fixLabel: "Remove the repeat", replacement: dup[1] });
    });
  });
  return marks;
}

const MARK_CLASS = "underline decoration-amber-500 decoration-wavy decoration-1 underline-offset-[4px] cursor-help";

export function mdToHtml(md: string, marks: Mark[] = []): string {
  const decorate = (text: string, block: string) => {
    let out = esc(text);
    for (const m of marks) {
      if (!block.includes(m.text)) continue;
      const e = esc(m.text);
      if (out.includes(e)) out = out.replace(e, `<span data-mark="${m.id}" data-kind="${m.kind}" class="${MARK_CLASS}">${e}</span>`);
    }
    return out;
  };
  const html: string[] = [];
  const lines = md.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
      i++;
    } else if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) items.push(`<li>${inline(lines[i++].replace(/^[-*]\s+/, ""))}</li>`);
      html.push(`<ul>${items.join("")}</ul>`);
    } else if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) items.push(`<li>${inline(lines[i++].replace(/^\d+\.\s+/, ""))}</li>`);
      html.push(`<ol>${items.join("")}</ol>`);
    } else if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
      html.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[-*]\s|>\s?|\d+\.\s)/.test(lines[i])) para.push(lines[i++]);
      const text = para.join(" ");
      const plain = !/[[*`]/.test(text);
      html.push(`<p>${plain && marks.length ? decorate(text, text) : inline(text)}</p>`);
    }
  }
  return html.join("");
}

function inlineMd(node: Node): string {
  let out = "";
  node.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      out += (n.textContent ?? "").replace(/\u00a0/g, " ");
      return;
    }
    if (n.nodeType !== Node.ELEMENT_NODE) return;
    const el = n as HTMLElement;
    if (el.hasAttribute("data-ghost")) return;
    const tag = el.tagName.toLowerCase();
    const inner = inlineMd(el);
    if (tag === "strong" || tag === "b") out += inner.trim() ? `**${inner}**` : inner;
    else if (tag === "em" || tag === "i") out += inner.trim() ? `*${inner}*` : inner;
    else if (tag === "a") out += `[${inner}](${el.getAttribute("href") ?? ""})`;
    else if (tag === "br") out += " ";
    else out += inner;
  });
  return out;
}

/** Reads the editor's DOM back as Markdown. */
export function domToMd(root: HTMLElement): string {
  const blocks: string[] = [];
  root.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = (n.textContent ?? "").trim();
      if (t) blocks.push(t);
      return;
    }
    const el = n as HTMLElement;
    if (el.nodeType !== Node.ELEMENT_NODE || el.hasAttribute("data-ghost")) return;
    const tag = el.tagName.toLowerCase();
    if (/^h[1-3]$/.test(tag)) blocks.push(`${"#".repeat(Number(tag[1]))} ${inlineMd(el).trim()}`);
    else if (tag === "ul") blocks.push([...el.children].map((li) => `- ${inlineMd(li).trim()}`).join("\n"));
    else if (tag === "ol") blocks.push([...el.children].map((li, i) => `${i + 1}. ${inlineMd(li).trim()}`).join("\n"));
    else if (tag === "blockquote") blocks.push(`> ${inlineMd(el).trim()}`);
    else {
      const t = inlineMd(el).trim();
      if (t) blocks.push(t);
    }
  });
  return blocks.join("\n\n").replace(/\n\n(- .*(?:\n- .*)*)(?=\n\n- )/g, "\n\n$1");
}

/** Replaces the first occurrence of `from` in the Markdown. */
export const replaceFirst = (md: string, from: string, to: string) => (from && md.includes(from) ? md.replace(from, () => to) : md);

/** Splits a streamed answer into small pieces for the token by token write-out. */
export const tokensOf = (text: string) => text.match(/\s*\S+\s*|\s+/g) ?? [];

/** Reads a model answer, whole or streamed, to the end. */
export async function collect(answer: string | Promise<string> | AsyncIterable<string>, onChunk?: (soFar: string) => void): Promise<string> {
  const resolved = await answer;
  if (typeof resolved === "string") return resolved;
  let all = "";
  for await (const chunk of resolved) {
    all += chunk;
    onChunk?.(all);
  }
  return all;
}
