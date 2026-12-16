/**
 * The small markdown subset a research answer uses, parsed with source offsets so streamed text can be split at
 * commit boundaries: paragraphs, ### headings, "- " and "1. " list items, **bold**, `code` and [n] citations.
 * Text is grouped into sentences, and a citation that follows a sentence belongs to it.
 */

export type Inline =
  | { kind: "text"; text: string; start: number; bold?: boolean; code?: boolean }
  | { kind: "cite"; n: number; start: number };

export interface Sentence {
  /** Unique within the answer. */
  id: number;
  parts: Inline[];
  /** Citation numbers attached to this sentence. */
  cites: number[];
}

export type Block =
  | { kind: "p"; key: number; sentences: Sentence[] }
  | { kind: "h"; key: number; sentences: Sentence[] }
  | { kind: "li"; key: number; ordered: boolean; marker: string; sentences: Sentence[] };

const INLINE = /\*\*([^*]+)\*\*|`([^`]+)`|\[(\d{1,2})\]/g;
const SENTENCE_END = /[.!?]["”')\]]?\s+/g;

function inlines(line: string, base: number): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  for (const m of line.matchAll(INLINE)) {
    const i = m.index ?? 0;
    if (i > at) out.push({ kind: "text", text: line.slice(at, i), start: base + at });
    if (m[1] !== undefined) out.push({ kind: "text", text: m[1], start: base + i + 2, bold: true });
    else if (m[2] !== undefined) out.push({ kind: "text", text: m[2], start: base + i + 1, code: true });
    else out.push({ kind: "cite", n: Number(m[3]), start: base + i });
    at = i + m[0].length;
  }
  // A half-received marker ("**bol", "[1") waits until it closes.
  let rest = line.slice(at);
  const open = rest.search(/\*\*[^*]*$|`[^`]*$|\[\d{0,2}$/);
  if (open >= 0) rest = rest.slice(0, open);
  if (rest) out.push({ kind: "text", text: rest, start: base + at });
  return out;
}

function sentences(parts: Inline[], nextId: () => number): Sentence[] {
  const out: Sentence[] = [];
  let cur: Sentence = { id: nextId(), parts: [], cites: [] };
  let ended = false;
  const close = () => {
    if (cur.parts.length) out.push(cur);
    cur = { id: nextId(), parts: [], cites: [] };
    ended = false;
  };
  for (const p of parts) {
    if (p.kind === "cite") {
      cur.parts.push(p);
      cur.cites.push(p.n);
      continue;
    }
    // Text after a finished sentence (and its citations) starts the next one.
    if (ended && cur.parts.length) close();
    let at = 0;
    for (const m of p.text.matchAll(SENTENCE_END)) {
      const end = (m.index ?? 0) + m[0].length;
      cur.parts.push({ ...p, text: p.text.slice(at, end), start: p.start + at });
      close();
      at = end;
    }
    const tail = p.text.slice(at);
    if (tail) {
      cur.parts.push({ ...p, text: tail, start: p.start + at });
      ended = /[.!?]["”')\]]?$/.test(tail);
    }
  }
  if (cur.parts.length) out.push(cur);
  return out;
}

export function parseAnswer(src: string): Block[] {
  const blocks: Block[] = [];
  let id = 0;
  const nextId = () => id++;
  let offset = 0;
  let para: { text: string; start: number } | null = null;
  const flush = () => {
    if (para && para.text.trim()) blocks.push({ kind: "p", key: para.start, sentences: sentences(inlines(para.text, para.start), nextId) });
    para = null;
  };
  for (const line of src.split("\n")) {
    const start = offset;
    offset += line.length + 1;
    const h = /^###\s+/.exec(line);
    const li = /^(\s*)(-|\d+\.)\s+/.exec(line);
    if (!line.trim()) flush();
    else if (h) {
      flush();
      blocks.push({ kind: "h", key: start, sentences: sentences(inlines(line.slice(h[0].length), start + h[0].length), nextId) });
    } else if (li) {
      flush();
      blocks.push({ kind: "li", key: start, ordered: li[2] !== "-", marker: li[2], sentences: sentences(inlines(line.slice(li[0].length), start + li[0].length), nextId) });
    } else if (para) para.text += `\n${line}`;
    else para = { text: line, start };
  }
  flush();
  return blocks;
}

/** Plain text of an answer for copying, with citations kept as [n]. */
export const plainAnswer = (src: string) => src.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/^###\s+/gm, "");

export const countWords = (src: string) => (plainAnswer(src).replace(/\[\d+\]/g, "").match(/\S+/g) ?? []).length;
