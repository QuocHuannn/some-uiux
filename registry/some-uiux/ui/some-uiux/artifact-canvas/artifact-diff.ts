/** @registry part-of="artifact-canvas" */
/** Pure parts of Artifact Canvas: a line diff with hunks and marked words, and a small Markdown reader for documents. */

export interface ArtifactVersion {
  id: string;
  content: string;
  /** One line on what this version changed. */
  summary: string;
  /** A time to show, e.g. "14:11". */
  time?: string;
}

export interface Artifact {
  id: string;
  title: string;
  kind: "code" | "document";
  language?: string;
  filename?: string;
  /** Oldest first. */
  versions: ArtifactVersion[];
}

export type DiffType = "eq" | "del" | "add";

export interface DiffRow {
  type: DiffType;
  text: string;
  /** Line number in the old text (eq and del). */
  a?: number;
  /** Line number in the new text (eq and add). */
  b?: number;
  /** Character ranges of `text` that changed inside a paired deleted or added line. */
  marks?: [number, number][];
}

export type DiffSegment =
  | { kind: "hunk"; rows: DiffRow[]; header: string }
  | { kind: "gap"; rows: DiffRow[] };

const CONTEXT = 3;

/** A longest-common-subsequence walk, with a changed block always written as its deletions then its additions. */
export function diffLines(oldLines: string[], newLines: string[]): DiffRow[] {
  let lo = 0;
  while (lo < oldLines.length && lo < newLines.length && oldLines[lo] === newLines[lo]) lo++;
  let hiA = oldLines.length;
  let hiB = newLines.length;
  while (hiA > lo && hiB > lo && oldLines[hiA - 1] === newLines[hiB - 1]) {
    hiA--;
    hiB--;
  }
  const a = oldLines.slice(lo, hiA);
  const b = newLines.slice(lo, hiB);
  const n = a.length;
  const m = b.length;
  const table: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);

  const out: DiffRow[] = [];
  let ai = 1;
  let bi = 1;
  for (let k = 0; k < lo; k++) out.push({ type: "eq", text: oldLines[k]!, a: ai++, b: bi++ });
  let dels: DiffRow[] = [];
  let adds: DiffRow[] = [];
  const flush = () => {
    out.push(...dels, ...adds);
    dels = [];
    adds = [];
  };
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      out.push({ type: "eq", text: a[i]!, a: ai++, b: bi++ });
      i++;
      j++;
    } else if (j >= m || (i < n && table[i + 1]![j]! >= table[i]![j + 1]!)) {
      dels.push({ type: "del", text: a[i]!, a: ai++ });
      i++;
    } else {
      adds.push({ type: "add", text: b[j]!, b: bi++ });
      j++;
    }
  }
  flush();
  for (let k = hiA; k < oldLines.length; k++) out.push({ type: "eq", text: oldLines[k]!, a: ai++, b: bi++ });
  return out;
}

const TOKEN = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;

/** Character ranges that differ between two lines, by words and punctuation, or null when they have too little in common to pair. */
export function wordMarks(oldText: string, newText: string): { del: [number, number][]; add: [number, number][] } | null {
  const ta = oldText.match(TOKEN) ?? [];
  const tb = newText.match(TOKEN) ?? [];
  if (ta.length * tb.length > 40_000) return null;
  const table: Uint16Array[] = Array.from({ length: ta.length + 1 }, () => new Uint16Array(tb.length + 1));
  for (let i = ta.length - 1; i >= 0; i--) for (let j = tb.length - 1; j >= 0; j--) table[i]![j] = ta[i] === tb[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const keepA = new Array<boolean>(ta.length).fill(false);
  const keepB = new Array<boolean>(tb.length).fill(false);
  let common = 0;
  for (let i = 0, j = 0; i < ta.length && j < tb.length; ) {
    if (ta[i] === tb[j]) {
      keepA[i] = keepB[j] = true;
      if (/\S/.test(ta[i]!)) common++;
      i++;
      j++;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++;
    else j++;
  }
  const words = (t: string[]) => t.filter((x) => /\S/.test(x)).length;
  const total = words(ta) + words(tb);
  if (!total || (2 * common) / total < 0.4) return null;
  const ranges = (tokens: string[], keep: boolean[]) => {
    const out: [number, number][] = [];
    let pos = 0;
    tokens.forEach((t, i) => {
      const end = pos + t.length;
      const changed = !keep[i];
      const space = /^\s+$/.test(t);
      // A kept space between two changed words belongs to the mark, so one phrase is one run.
      const bridge = keep[i] && space && i > 0 && i < tokens.length - 1 && !keep[i - 1] && !keep[i + 1];
      if (changed || bridge) {
        const last = out[out.length - 1];
        if (last && last[1] === pos) last[1] = end;
        else out.push([pos, end]);
      }
      pos = end;
    });
    // Whitespace alone is not worth marking.
    return out.filter(([s, e]) => /\S/.test((tokens.join("") as string).slice(s, e)));
  };
  return { del: ranges(ta, keepA), add: ranges(tb, keepB) };
}

/** Marks the words that changed in lines of a changed block that line up (first deletion with first addition, and so on). */
function markPairs(rows: DiffRow[]) {
  let i = 0;
  while (i < rows.length) {
    if (rows[i]!.type === "eq") {
      i++;
      continue;
    }
    const start = i;
    while (i < rows.length && rows[i]!.type === "del") i++;
    const mid = i;
    while (i < rows.length && rows[i]!.type === "add") i++;
    const dels = rows.slice(start, mid);
    const adds = rows.slice(mid, i);
    for (let k = 0; k < Math.min(dels.length, adds.length); k++) {
      const m = wordMarks(dels[k]!.text, adds[k]!.text);
      if (m) {
        dels[k]!.marks = m.del;
        adds[k]!.marks = m.add;
      }
    }
  }
}

/** Changed lines with three lines of context, as hunks, and the stretches between them as gaps to unfold. */
export function diffSegments(oldText: string, newText: string): DiffSegment[] {
  const rows = diffLines(oldText.split("\n"), newText.split("\n"));
  markPairs(rows);
  const near = new Array<boolean>(rows.length).fill(false);
  rows.forEach((r, i) => {
    if (r.type === "eq") return;
    for (let k = Math.max(0, i - CONTEXT); k <= Math.min(rows.length - 1, i + CONTEXT); k++) near[k] = true;
  });
  const out: DiffSegment[] = [];
  let aPos = 1;
  let bPos = 1;
  let i = 0;
  while (i < rows.length) {
    const visible = near[i]!;
    const group: DiffRow[] = [];
    const startA = aPos;
    const startB = bPos;
    while (i < rows.length && near[i] === visible) {
      const r = rows[i++]!;
      group.push(r);
      if (r.type !== "add") aPos++;
      if (r.type !== "del") bPos++;
    }
    if (!visible) out.push({ kind: "gap", rows: group });
    else {
      const aLen = group.filter((r) => r.type !== "add").length;
      const bLen = group.filter((r) => r.type !== "del").length;
      out.push({ kind: "hunk", rows: group, header: `@@ −${startA},${aLen} +${startB},${bLen} @@` });
    }
  }
  return out;
}

/** How many lines a version added and removed against the one before it. */
export function diffStats(oldText: string, newText: string): { added: number; removed: number } {
  const rows = diffLines(oldText.split("\n"), newText.split("\n"));
  return { added: rows.filter((r) => r.type === "add").length, removed: rows.filter((r) => r.type === "del").length };
}

/** The line numbers of `newText` that a version added or changed. */
export function changedLines(oldText: string, newText: string): Set<number> {
  const out = new Set<number>();
  for (const r of diffLines(oldText.split("\n"), newText.split("\n"))) if (r.type === "add" && r.b) out.add(r.b);
  return out;
}

export type DocInline = { kind: "text" | "bold" | "code"; text: string };
export type DocBlock = { kind: "h1" | "h2" | "h3" | "p"; inline: DocInline[] } | { kind: "ul" | "ol"; items: DocInline[][] };

const INLINE = /\*\*([^*]+)\*\*|`([^`]+)`/g;

export function docInline(s: string): DocInline[] {
  const out: DocInline[] = [];
  let last = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > last) out.push({ kind: "text", text: s.slice(last, m.index) });
    out.push(m[1] !== undefined ? { kind: "bold", text: m[1] } : { kind: "code", text: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ kind: "text", text: s.slice(last) });
  return out;
}

/** Headings (#, ##, ###), "- " and "1. " lists, paragraphs, **bold** and `code`. */
export function parseDocument(text: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  let para: string[] = [];
  let list: { kind: "ul" | "ol"; items: DocInline[][] } | null = null;
  const flushPara = () => {
    if (para.length) blocks.push({ kind: "p", inline: docInline(para.join(" ")) });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^\s*[-*]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (h) {
      flushPara();
      flushList();
      blocks.push({ kind: (["h1", "h2", "h3"] as const)[h[1]!.length - 1]!, inline: docInline(h[2]!) });
    } else if (ul || ol) {
      flushPara();
      const kind = ul ? "ul" : "ol";
      if (list && list.kind !== kind) flushList();
      list ??= { kind, items: [] };
      list.items.push(docInline((ul ?? ol)![1]!));
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return blocks;
}
