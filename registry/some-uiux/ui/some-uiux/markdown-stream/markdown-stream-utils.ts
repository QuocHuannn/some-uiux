/** @registry part-of="markdown-stream" */
/**
 * Adapted from ibelick/prompt-kit (MIT, © 2025 Julien Thibeaut) components/prompt-kit/markdown.tsx @5a94966.
 * Rewritten without dependencies: a small block and inline parser for the markdown models write (CommonMark
 * blocks plus GFM tables, task lists, strikethrough and autolinks), made safe for half-streamed text.
 * No raw HTML: tags stay text. Pure functions, no React.
 */

export type MdAlign = "left" | "center" | "right" | null;

export type MdInline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong" | "em" | "del"; c: MdInline[] }
  /** `href` is undefined for a link that is still streaming in or whose target is not allowed. */
  | { t: "link"; href?: string; c: MdInline[] }
  | { t: "br" };

export interface MdListItem {
  /** null: not a task. */
  checked: boolean | null;
  blocks: MdBlock[];
}

export type MdBlock =
  | { t: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; raw: string; text: string }
  | { t: "p"; raw: string; text: string }
  | { t: "code"; raw: string; lang?: string; code: string; open: boolean }
  | { t: "quote"; raw: string; blocks: MdBlock[] }
  | { t: "list"; raw: string; ordered: boolean; start: number; loose: boolean; items: MdListItem[] }
  | { t: "table"; raw: string; align: MdAlign[]; head: string[]; rows: string[][] }
  | { t: "hr"; raw: string };

const FENCE = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}>[ \t]?/;
const ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|[ \t]*)$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const DELIM = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const blank = (s: string) => !s.trim();
const indentOf = (s: string) => {
  let n = 0;
  for (const ch of s) {
    if (ch === " ") n++;
    else if (ch === "\t") n += 4 - (n % 4);
    else break;
  }
  return n;
};
/** Remove up to `n` columns of leading indentation. */
const dedent = (s: string, n: number) => {
  let col = 0;
  let i = 0;
  while (i < s.length && col < n && (s[i] === " " || s[i] === "\t")) {
    col += s[i] === "\t" ? 4 - (col % 4) : 1;
    i++;
  }
  return s.slice(i);
};

/** Cells of a table row: outer pipes optional, `\|` keeps a pipe inside a cell, pipes inside `code` are kept. */
export function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  let tick = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "`") {
      tick = tick ? 0 : 1;
      cur += ch;
    } else if (ch === "|" && !tick) {
      cells.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const alignOf = (cell: string): MdAlign => {
  const c = cell.trim();
  const l = c.startsWith(":");
  const r = c.endsWith(":");
  return l && r ? "center" : r ? "right" : l ? "left" : null;
};

const isTableStart = (lines: string[], i: number) => (lines[i] ?? "").includes("|") && DELIM.test(lines[i + 1] ?? "") && (lines[i + 1] ?? "").includes("-");

/** A line that ends a paragraph because a new block starts on it. */
function interrupts(line: string, lines: string[], i: number): boolean {
  if (FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line)) return true;
  const m = ITEM.exec(line);
  // A list interrupts a paragraph only with content, and an ordered one only when it starts at 1 (CommonMark).
  if (m && m[4] && indentOf(m[1] ?? "") < 4 && (/^[-*+]$/.test(m[2] ?? "") || /^1[.)]$/.test(m[2] ?? ""))) return true;
  return isTableStart(lines, i);
}

/** Parse markdown into blocks. Each block keeps its `raw` source, so a renderer can skip blocks that did not change. */
export function parseBlocks(src: string): MdBlock[] {
  return blocksOf(src.replace(/\r\n?/g, "\n").split("\n"));
}

function blocksOf(lines: string[]): MdBlock[] {
  const out: MdBlock[] = [];
  let i = 0;
  const n = lines.length;
  while (i < n) {
    const line = lines[i] ?? "";
    if (blank(line)) {
      i++;
      continue;
    }
    const start = i;
    const raw = () => lines.slice(start, i).join("\n");

    // Fenced code. No closing fence (still streaming): it runs to the end.
    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1] ?? "```";
      const indent = indentOf(line);
      const body: string[] = [];
      let open = true;
      i++;
      while (i < n) {
        const l = lines[i] ?? "";
        const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(l);
        if (close && close[1]?.[0] === mark[0] && (close[1]?.length ?? 0) >= mark.length) {
          open = false;
          i++;
          break;
        }
        body.push(dedent(l, indent));
        i++;
      }
      out.push({ t: "code", raw: raw(), lang: fence[2] || undefined, code: body.join("\n"), open });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      i++;
      out.push({ t: "heading", level: (heading[1]?.length ?? 1) as 1, raw: raw(), text: (heading[2] ?? "").trim() });
      continue;
    }

    if (HR.test(line)) {
      i++;
      out.push({ t: "hr", raw: raw() });
      continue;
    }

    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < n && !blank(lines[i] ?? "")) {
        const l = lines[i] ?? "";
        if (QUOTE.test(l)) inner.push(l.replace(QUOTE, ""));
        else if (interrupts(l, lines, i)) break;
        else inner.push(l); // lazy continuation of the quoted paragraph
        i++;
      }
      out.push({ t: "quote", raw: raw(), blocks: blocksOf(inner) });
      continue;
    }

    const item = ITEM.exec(line);
    if (item && indentOf(item[1] ?? "") < 4) {
      const list = parseList(lines, i);
      i = list.end;
      out.push({ ...list.block, raw: raw() });
      continue;
    }

    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1] ?? "").map(alignOf);
      i += 2;
      const rows: string[][] = [];
      while (i < n && !blank(lines[i] ?? "") && (lines[i] ?? "").includes("|")) {
        const cells = splitRow(lines[i] ?? "");
        rows.push(head.map((_, c) => cells[c] ?? ""));
        i++;
      }
      out.push({ t: "table", raw: raw(), align: head.map((_, c) => align[c] ?? null), head, rows });
      continue;
    }

    // Paragraph, possibly a setext heading (a line of = or - right under it).
    const para: string[] = [line.trim()];
    i++;
    let level: 1 | 2 | 0 = 0;
    while (i < n) {
      const l = lines[i] ?? "";
      if (blank(l)) break;
      const setext = SETEXT.exec(l);
      if (setext) {
        level = setext[1]?.[0] === "=" ? 1 : 2;
        i++;
        break;
      }
      if (interrupts(l, lines, i)) break;
      para.push(l.trim());
      i++;
    }
    out.push(level ? { t: "heading", level, raw: raw(), text: para.join(" ") } : { t: "p", raw: raw(), text: para.join("\n") });
  }
  return out;
}

/** A list from line `from`: items, nesting by indentation, task boxes, loose or tight. Lenient about nested indents. */
function parseList(lines: string[], from: number): { block: Extract<MdBlock, { t: "list" }>; end: number } {
  const first = ITEM.exec(lines[from] ?? "")!;
  const baseIndent = indentOf(first[1] ?? "");
  const ordered = /\d/.test(first[2] ?? "");
  const kind = ordered ? (first[2] ?? ".").slice(-1) : first[2];
  const start = ordered ? parseInt(first[2] ?? "1", 10) : 1;
  const items: MdListItem[] = [];
  let loose = false;
  let i = from;
  const n = lines.length;

  while (i < n) {
    const m = ITEM.exec(lines[i] ?? "");
    if (!m) break;
    const indent = indentOf(m[1] ?? "");
    const marker = m[2] ?? "-";
    const same = ordered ? /\d/.test(marker) && marker.slice(-1) === kind : marker === kind;
    if (indent !== baseIndent && !(indent < baseIndent + 2 && indent >= baseIndent)) break;
    if (!same) break;
    const gap = (m[3] ?? " ").length;
    const contentCol = indent + marker.length + (gap > 4 ? 1 : Math.max(1, gap));
    const body: string[] = [m[4] ?? ""];
    i++;
    let sawBlank = false;
    while (i < n) {
      const l = lines[i] ?? "";
      if (blank(l)) {
        sawBlank = true;
        body.push("");
        i++;
        continue;
      }
      const li = indentOf(l);
      const sub = ITEM.exec(l);
      // A deeper line (or a nested marker indented past this one's) belongs to this item.
      if (li >= contentCol || (sub && li > indent)) {
        if (sawBlank && li >= contentCol && body.some((b) => !blank(b))) loose = loose || !sub;
        body.push(dedent(l, Math.min(li, contentCol)));
        sawBlank = false;
        i++;
        continue;
      }
      if (sawBlank) break;
      // Lazy continuation of the item's paragraph.
      if (!sub && !interrupts(l, lines, i)) {
        body.push(l.trim());
        i++;
        continue;
      }
      break;
    }
    // Trailing blank lines are not part of the item; a blank line before the next item of this list makes it loose.
    while (body.length && blank(body[body.length - 1] ?? "")) body.pop();
    const next = ITEM.exec(lines[i] ?? "");
    const continues = Boolean(next && indentOf(next[1] ?? "") === baseIndent && (ordered ? /\d/.test(next[2] ?? "") && next[2]?.slice(-1) === kind : next[2] === kind));
    if (sawBlank && continues) loose = true;
    let checked: boolean | null = null;
    const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body[0] ?? "");
    if (task) {
      checked = task[1] !== " ";
      body[0] = (body[0] ?? "").slice(task[0].length);
    }
    items.push({ checked, blocks: blocksOf(body) });
    // A blank line ends the list unless the next line is another item of it.
    if (sawBlank && !continues) break;
  }
  return { block: { t: "list", raw: "", ordered, start, loose, items }, end: i };
}

/**
 * While streaming, hold back a last line that is only the start of a block marker ("-", "1.", "#", "``",
 * an opening fence still being typed, a table header waiting for its delimiter row). Shown as text for a moment,
 * it would jump to a different block one token later.
 */
export function holdBack(src: string): string {
  const text = src.replace(/\r\n?/g, "\n");
  const cut = text.lastIndexOf("\n");
  const last = text.slice(cut + 1);
  const before = cut === -1 ? "" : text.slice(0, cut);
  // Inside an open fence only a partial closing fence is held.
  if (insideOpenFence(before)) return /^ {0,3}(`{1,}|~{1,})[ \t]*$/.test(last) ? before : text;
  // An opening fence: held until its line ends, so the language label never shows half typed.
  if (/^ {0,3}(?:`{1,2}|~{1,2})[ \t]*$/.test(last) || FENCE.test(last)) return before;
  if (/^[ \t]*(?:#{1,6}|[-*+_=]{1,2}|\d{1,9}[.)]?|>)[ \t]*$/.test(last)) return before;
  // A task box still being typed ("- [", "- [x") would show as text, then turn into a box.
  if (/^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[[ xX]?\]?[ \t]*$/.test(last)) return before;
  if (/^[ \t]*\|/.test(last)) {
    const rows = before.split("\n");
    const p1 = rows[rows.length - 1] ?? "";
    const p2 = rows[rows.length - 2] ?? "";
    // A header row waits for its delimiter row.
    if (!p1.includes("|")) return before;
    // The delimiter row being typed: hold it and its header until it is a valid delimiter.
    if (!p2.includes("|") && !DELIM.test(p1) && !(DELIM.test(last) && last.includes("-"))) return rows.slice(0, -1).join("\n");
  }
  return text;
}

function insideOpenFence(text: string): boolean {
  let open: string | null = null;
  for (const l of text.split("\n")) {
    if (open) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(l);
      if (close && close[1]?.[0] === open[0] && (close[1]?.length ?? 0) >= open.length) open = null;
    } else {
      const f = FENCE.exec(l);
      if (f) open = f[1] ?? null;
    }
  }
  return open !== null;
}

/* ── Inline ─────────────────────────────────────────────────────────────── */

const PUNCT = /[!-/:-@[-`{-~]/;
const WORD = /[\p{L}\p{N}]/u;
const URL_RE = /^(?:https?:\/\/|www\.)[^\s<]+/i;

/** A bare URL without trailing punctuation; a trailing ")" stays when it closes a "(" inside the URL (GFM). */
function trimUrl(raw: string): string {
  let url = raw;
  for (;;) {
    const last = url[url.length - 1] ?? "";
    if (/[?!.,:;*_~"'\]]/.test(last)) url = url.slice(0, -1);
    else if (last === ")" && (url.match(/\)/g)?.length ?? 0) > (url.match(/\(/g)?.length ?? 0)) url = url.slice(0, -1);
    else return url;
  }
}

/**
 * Inline markdown: `code`, **strong**, *em*, ~~del~~, [links](url), <autolinks>, bare URLs, `\` escapes and line
 * breaks. With `tail` (the end of a streaming text) an unclosed marker runs to the end instead of showing as a
 * stray `*`, and a link still being typed shows its text without a target.
 */
export function parseInline(src: string, tail = false, safe: (href: string) => string | undefined = (h) => h): MdInline[] {
  const out: MdInline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  const push = (node: MdInline) => {
    flush();
    out.push(node);
  };
  let i = 0;
  const s = src;
  while (i < s.length) {
    const ch = s[i] ?? "";
    const prev = s[i - 1] ?? "";

    if (ch === "\\" && PUNCT.test(s[i + 1] ?? "")) {
      text += s[i + 1];
      i += 2;
      continue;
    }
    if (ch === "\n") {
      push({ t: "br" });
      i++;
      continue;
    }

    if (ch === "`") {
      let run = 1;
      while (s[i + run] === "`") run++;
      const fence = "`".repeat(run);
      let j = s.indexOf(fence, i + run);
      while (j !== -1 && s[j + run] === "`") j = s.indexOf(fence, j + run + 1);
      if (j !== -1 || tail) {
        const body = s.slice(i + run, j === -1 ? s.length : j).replace(/\n/g, " ");
        const v = body.length > 2 && body.startsWith(" ") && body.endsWith(" ") ? body.slice(1, -1) : body;
        if (v) push({ t: "code", v });
        i = j === -1 ? s.length : j + run;
        continue;
      }
      text += fence;
      i += run;
      continue;
    }

    if ((ch === "*" || ch === "_" || ch === "~") && (ch !== "~" || s[i + 1] === "~")) {
      const double = s[i + 1] === ch;
      const mark = ch === "~" ? "~~" : double ? ch + ch : ch;
      const after = s[i + mark.length] ?? "";
      // Opens only before non-space; `_` never inside a word (snake_case stays as typed).
      const canOpen = after !== "" ? !/\s/.test(after) && !(ch === "_" && WORD.test(prev)) : tail;
      if (canOpen) {
        const close = findClose(s, i + mark.length, mark);
        if (close !== -1 || tail) {
          const inner = s.slice(i + mark.length, close === -1 ? s.length : close);
          const kind = ch === "~" ? "del" : mark.length === 2 ? "strong" : "em";
          const c = parseInline(inner, tail && close === -1, safe);
          if (c.length) push({ t: kind, c });
          i = close === -1 ? s.length : close + mark.length;
          continue;
        }
      }
      // A run of 3+ markers that never closes is text as typed.
      let run = 1;
      while (s[i + run] === ch) run++;
      text += ch.repeat(run);
      i += run;
      continue;
    }

    if (ch === "[" || (ch === "!" && s[i + 1] === "[")) {
      const at = ch === "!" ? i + 1 : i;
      const close = matchBracket(s, at);
      if (close === -1) {
        if (tail && !/[\]\n]/.test(s.slice(at))) {
          // "[Read the gui": show the words now, the link when it is complete.
          const c = parseInline(s.slice(at + 1), true, safe);
          if (c.length) push({ t: "link", c });
          i = s.length;
          continue;
        }
      } else if (tail && close === s.length - 1) {
        // "[the guide]" with its "(url)" still to come.
        push({ t: "link", c: parseInline(s.slice(at + 1, close), false, safe) });
        i = s.length;
        continue;
      } else if (s[close + 1] === "(") {
        const end = closeParen(s, close + 2);
        const label = s.slice(at + 1, close);
        if (end !== -1) {
          const target = s.slice(close + 2, end).trim().replace(/^<|>$/g, "");
          const href = target.split(/\s+/)[0] ?? "";
          push({ t: "link", href: safe(href), c: parseInline(label, false, safe) });
          i = end + 1;
          continue;
        }
        if (tail) {
          push({ t: "link", c: parseInline(label, false, safe) });
          i = s.length;
          continue;
        }
      }
    }

    if (ch === "<") {
      const auto = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i.exec(s.slice(i));
      if (auto) {
        push({ t: "link", href: safe(auto[1] ?? ""), c: [{ t: "text", v: auto[1] ?? "" }] });
        i += auto[0].length;
        continue;
      }
    }

    if ((ch === "h" || ch === "w") && !WORD.test(prev)) {
      const match = URL_RE.exec(s.slice(i));
      const v = match ? trimUrl(match[0]) : "";
      if (/^(?:https?:\/\/|www\.)./i.test(v) && !(tail && i + match![0].length === s.length)) {
        push({ t: "link", href: safe(v.startsWith("www.") ? `https://${v}` : v), c: [{ t: "text", v }] });
        i += v.length;
        continue;
      }
    }

    text += ch;
    i++;
  }
  flush();
  return out;
}

/** Index of the closing `mark` for an opener before `from`: not preceded by space, and for `_` not inside a word. */
function findClose(s: string, from: number, mark: string): number {
  let j = from;
  while (j < s.length) {
    const ch = s[j];
    if (ch === "\\") {
      j += 2;
      continue;
    }
    if (ch === "`") {
      // Skip code spans: markers inside them do not count.
      let run = 1;
      while (s[j + run] === "`") run++;
      const end = s.indexOf("`".repeat(run), j + run);
      if (end === -1) return -1;
      j = end + run;
      continue;
    }
    if (s.startsWith(mark, j) && j > from && !/\s/.test(s[j - 1] ?? "")) {
      const next = s[j + mark.length] ?? "";
      // For a single marker, skip a double one (that is a nested strong).
      if (mark.length === 1 && next === mark) {
        const close = findClose(s, j + 2, mark + mark);
        if (close === -1) return -1;
        j = close + 2;
        continue;
      }
      if (mark[0] === "_" && WORD.test(next)) {
        j++;
        continue;
      }
      return j;
    }
    if (mark.length === 2 && mark[0] !== "~" && ch === mark[0] && s[j + 1] !== mark[0] && s[j - 1] !== mark[0]) {
      // A single marker inside a double one: skip its emphasis so `**a *b* c**` closes at the right place.
      const close = findClose(s, j + 1, mark[0] ?? "*");
      if (close !== -1) {
        j = close + 1;
        continue;
      }
    }
    j++;
  }
  return -1;
}

/** Index of the `)` that ends a link target starting at `from`, with balanced parentheses inside it, or -1. */
function closeParen(s: string, from: number): number {
  let depth = 0;
  for (let j = from; j < s.length; j++) {
    const ch = s[j];
    if (ch === "\\") j++;
    else if (ch === "\n") return -1;
    else if (ch === "(") depth++;
    else if (ch === ")" && depth-- === 0) return j;
  }
  return -1;
}

function matchBracket(s: string, at: number): number {
  let depth = 0;
  for (let j = at; j < s.length; j++) {
    const ch = s[j];
    if (ch === "\\") {
      j++;
      continue;
    }
    if (ch === "\n" && s[j + 1] === "\n") return -1;
    if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) return j;
  }
  return -1;
}

/** Plain text of inline nodes, e.g. for an accessible name. */
export function inlineText(nodes: MdInline[]): string {
  return nodes.map((n) => (n.t === "text" || n.t === "code" ? n.v : n.t === "br" ? " " : inlineText(n.c))).join("");
}
