/** @registry part-of="log-viewer" */
/** Pure parts of LogViewer: terminal colours, the incremental scan for levels and search, and row heights for a virtual list. No React. */

export type LogLevel = "error" | "warn" | "info" | "debug";
export const LOG_LEVELS: readonly LogLevel[] = ["error", "warn", "info", "debug"];

export interface LogLine {
  /** When it was written, ms since epoch. */
  at?: number;
  level?: LogLevel;
  /** The message. May hold ANSI colours and line breaks, such as a stack trace. */
  text: string;
  /** Who wrote it: a service, a job, a file. */
  source?: string;
}

/** Line numbers, both ends included. */
export interface LogRange {
  from: number;
  to: number;
}

/* ── Terminal text ── */

const ESC = "\u001b";
// Everything a terminal acts on that is not a colour: cursor moves, titles, links.
const CONTROL = new RegExp(`${ESC}(?:\\[[0-?]*[ -/]*[@-ln-~]|\\][^\\u0007${ESC}]*(?:\\u0007|${ESC}\\\\)|[@-Z\\\\^_])`, "g");
const SGR = new RegExp(`${ESC}\\[([0-9;:]*)m`, "g");

/** Text with every escape gone except colours. A progress bar that rewrites its line with \r keeps its last state. */
function tidy(text: string): string {
  let t = text;
  if (t.includes(ESC)) t = t.replace(CONTROL, "");
  if (t.includes("\r"))
    t = t
      .split("\n")
      .map((l) => {
        const line = l.endsWith("\r") ? l.slice(0, -1) : l;
        return line.slice(line.lastIndexOf("\r") + 1);
      })
      .join("\n");
  return t;
}

/** The words of a line, without colours: what search looks through and what is copied. */
export function plainText(text: string): string {
  const t = tidy(text);
  return t.includes(ESC) ? t.replace(SGR, "") : t;
}

/** One of the 16 terminal colours by number, or any CSS colour for the 256 and 24-bit ones. */
export type AnsiColor = number | string;
export interface AnsiRun {
  text: string;
  fg?: AnsiColor;
  bg?: AnsiColor;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
}

/** Colour `n` of the 256 palette. The first 16 stay numbers, so a theme can draw them. */
function palette(n: number): AnsiColor {
  if (n < 16) return n;
  if (n >= 232) return `rgb(${Array(3).fill(8 + (n - 232) * 10).join(" ")})`;
  const c = n - 16;
  const level = (v: number) => (v ? 55 + v * 40 : 0);
  return `rgb(${level(Math.floor(c / 36))} ${level(Math.floor(c / 6) % 6)} ${level(c % 6)})`;
}

/** Splits a line at its colour codes. Each line starts plain: a colour does not leak into the next one. */
export function parseAnsi(text: string): AnsiRun[] {
  const t = tidy(text);
  if (!t.includes(ESC)) return t ? [{ text: t }] : [];
  const runs: AnsiRun[] = [];
  let style: Omit<AnsiRun, "text"> = {};
  let from = 0;
  const add = (to: number) => {
    if (to > from) runs.push({ text: t.slice(from, to), ...style });
  };
  for (const m of t.matchAll(SGR)) {
    add(m.index);
    from = m.index + m[0].length;
    const codes = (m[1] || "0").split(/[;:]/).map(Number);
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i] ?? 0;
      if (c === 0) style = {};
      else if (c === 1) style = { ...style, bold: true };
      else if (c === 2) style = { ...style, dim: true };
      else if (c === 3) style = { ...style, italic: true };
      else if (c === 4) style = { ...style, underline: true };
      else if (c === 22) style = { ...style, bold: undefined, dim: undefined };
      else if (c === 23) style = { ...style, italic: undefined };
      else if (c === 24) style = { ...style, underline: undefined };
      else if (c >= 30 && c <= 37) style = { ...style, fg: c - 30 };
      else if (c >= 90 && c <= 97) style = { ...style, fg: c - 82 };
      else if (c === 39) style = { ...style, fg: undefined };
      else if (c >= 40 && c <= 47) style = { ...style, bg: c - 40 };
      else if (c >= 100 && c <= 107) style = { ...style, bg: c - 92 };
      else if (c === 49) style = { ...style, bg: undefined };
      else if (c === 38 || c === 48) {
        const rgb = codes[i + 1] === 2;
        const color = rgb ? `rgb(${codes.slice(i + 2, i + 5).join(" ")})` : palette(codes[i + 2] ?? 0);
        style = c === 38 ? { ...style, fg: color } : { ...style, bg: color };
        i += rgb ? 4 : 2;
      }
    }
  }
  add(t.length);
  return runs;
}

/** What a line says: who wrote it and the message, without colours. Search, wrapping and copying all go by this. */
export const said = (line: LogLine): string => (line.source ? `${line.source} ${plainText(line.text)}` : plainText(line.text));
/** When it was written, or undefined when the time is missing or cannot be read. */
export const writtenAt = (line: LogLine | undefined): number | undefined => (Number.isFinite(line?.at) ? line!.at : undefined);

const escaped = (query: string) => query.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");

/** Cuts runs at the places `query` is found, so a hit that crosses a colour change is still marked whole. */
export function markRuns(runs: AnsiRun[], query: string): (AnsiRun & { hit?: boolean })[] {
  if (!query) return runs;
  const text = runs.map((r) => r.text).join("");
  const hits = [...text.matchAll(new RegExp(escaped(query), "giu"))].map((m) => [m.index, m.index + m[0].length] as const);
  if (!hits.length) return runs;
  const out: (AnsiRun & { hit?: boolean })[] = [];
  let at = 0;
  let h = 0;
  for (const run of runs) {
    const end = at + run.text.length;
    let p = at;
    while (p < end) {
      while (h < hits.length && hits[h]![1] <= p) h++;
      const hit = hits[h];
      const inside = !!hit && hit[0] <= p;
      const to = Math.min(end, !hit ? end : inside ? hit[1] : hit[0]);
      out.push({ ...run, text: run.text.slice(p - at, to - at), ...(inside && { hit: true }) });
      p = to;
    }
    at = end;
  }
  return out;
}

/* ── Which lines are on show ── */

/** The first index whose number is `target` or more. */
export function lowerBound(numbers: readonly number[], target: number): number {
  let lo = 0;
  let hi = numbers.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((numbers[mid] ?? 0) < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export interface LogQuery {
  lines: readonly LogLine[];
  /** Number of `lines[0]`. */
  first: number;
  /** Levels to show; empty shows every line. */
  levels: readonly LogLevel[];
  search: string;
  /** Leave out the lines the search does not find. */
  onlyMatches: boolean;
}

export interface LogScan {
  /** Numbers of the lines on show, or null when that is all of them. */
  view: readonly number[] | null;
  /** Numbers of the lines on show that the search finds. */
  matches: readonly number[];
  counts: Readonly<Record<LogLevel, number>>;
}

/**
 * Finds the lines to show. It keeps the last answer: when lines were added at the end or dropped from the start, only
 * the new ones are read, so a log that grows by ten lines costs ten lines however long it is.
 */
export function createScanner(): (query: LogQuery) => LogScan {
  let last: LogQuery | null = null;
  let view: number[] = [];
  let matches: number[] = [];
  let counts: Record<LogLevel, number> = { error: 0, warn: 0, info: 0, debug: 0 };
  return (q) => {
    const { lines, first, levels, search, onlyMatches } = q;
    const end = first + lines.length;
    // The lines from `first` up to `kept` are the very objects of last time.
    let kept = first;
    const skip = last ? first - last.first : -1;
    if (last && skip >= 0) {
      let i = 0;
      while (i < lines.length && i + skip < last.lines.length && lines[i] === last.lines[i + skip]) i++;
      kept = first + i;
    }
    const next = kept === first ? { error: 0, warn: 0, info: 0, debug: 0 } : { ...counts };
    if (last && kept > first) {
      const gone = (i: number) => {
        const l = last!.lines[i]?.level;
        if (l) next[l]--;
      };
      for (let i = 0; i < skip; i++) gone(i);
      for (let i = kept - last.first; i < last.lines.length; i++) gone(i);
    }
    for (let n = kept; n < end; n++) {
      const l = lines[n - first]!.level;
      if (l) next[l]++;
    }
    counts = next;

    const same = !!last && last.search === search && last.onlyMatches === onlyMatches && last.levels.length === levels.length && last.levels.every((l) => levels.includes(l));
    const from = same ? kept : first;
    const filtered = levels.length > 0 || (onlyMatches && !!search);
    const range = (list: number[]) => (same ? list.slice(lowerBound(list, first), lowerBound(list, from)) : []);
    view = range(view);
    matches = range(matches);
    if (filtered || search) {
      const pattern = search ? new RegExp(escaped(search), "iu") : null;
      for (let n = from; n < end; n++) {
        const line = lines[n - first]!;
        if (levels.length && !(line.level && levels.includes(line.level))) continue;
        const hit = !!pattern && pattern.test(said(line));
        if (hit) matches.push(n);
        if (filtered && (hit || !onlyMatches || !pattern)) view.push(n);
      }
    }
    last = q;
    return { view: filtered ? view : null, matches, counts };
  };
}

/* ── Row heights ── */

/** How many text rows a line takes: its own line breaks, and the wrapping when `cols` characters fit. */
export function textRows(text: string, cols: number | null): number {
  const t = plainText(text);
  if (!t.includes("\n")) return cols ? Math.max(1, Math.ceil(t.length / cols)) : 1;
  let rows = 0;
  for (const part of t.split("\n")) rows += cols ? Math.max(1, Math.ceil(part.length / cols)) : 1;
  return rows;
}

/**
 * Row heights as a Fenwick tree: the place of a row, the row at a place and a corrected height each take a handful of
 * steps with a million rows, and adding a row never touches the others.
 */
export class RowHeights {
  private tree = new Float64Array(1024);
  private each = new Float64Array(1024);
  /** Rows in the list. */
  size = 0;

  clear() {
    this.size = 0;
  }
  /** Keeps the first `n` rows. */
  truncate(n: number) {
    this.size = Math.min(this.size, Math.max(0, n));
  }
  push(height: number) {
    const i = ++this.size;
    if (i >= this.tree.length) {
      const grow = (a: Float64Array) => {
        const b = new Float64Array(a.length * 2);
        b.set(a);
        return b;
      };
      this.tree = grow(this.tree);
      this.each = grow(this.each);
    }
    this.each[i] = height;
    let sum = height;
    for (let j = i - 1; j > i - (i & -i); j -= j & -j) sum += this.tree[j]!;
    this.tree[i] = sum;
  }
  height(index: number): number {
    return index >= 0 && index < this.size ? this.each[index + 1]! : 0;
  }
  /** Returns true when the height was another. */
  set(index: number, height: number): boolean {
    const by = height - this.height(index);
    if (!by || index < 0 || index >= this.size) return false;
    this.each[index + 1] = height;
    for (let j = index + 1; j <= this.size; j += j & -j) this.tree[j]! += by;
    return true;
  }
  /** Where row `index` starts. */
  offset(index: number): number {
    let sum = 0;
    for (let j = Math.min(Math.max(0, index), this.size); j > 0; j -= j & -j) sum += this.tree[j]!;
    return sum;
  }
  get total(): number {
    return this.offset(this.size);
  }
  /** The row at `y`, held to the first and last row. */
  at(y: number): number {
    let i = 0;
    let left = Math.max(0, y);
    for (let step = 1 << (31 - Math.clz32(Math.max(1, this.size))); step; step >>= 1) {
      if (i + step <= this.size && this.tree[i + step]! <= left) {
        i += step;
        left -= this.tree[i]!;
      }
    }
    return Math.max(0, Math.min(i, this.size - 1));
  }
}

/* ── Times and links ── */

/** Time since the start as +0.000, +1:02.345 or +3:04:05.678. */
export function elapsedText(ms: number): string {
  const sign = ms < 0 ? "-" : "+";
  const t = Math.abs(Math.round(ms));
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor(t / 60_000) % 60;
  const s = Math.floor(t / 1000) % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return `${sign}${h ? `${h}:${two(m)}:${two(s)}` : m ? `${m}:${two(s)}` : s}.${String(t % 1000).padStart(3, "0")}`;
}

/** 950, 1.2k, 104k, 2.4M: short enough for a filter button. */
export function shortCount(n: number): string {
  if (n < 1000) return String(n);
  const [v, unit] = n < 1_000_000 ? [n / 1000, "k"] : [n / 1_000_000, "M"];
  return `${v < 10 ? Number((Math.floor(v * 10) / 10).toFixed(1)) : Math.floor(v)}${unit}`;
}

/** "L120" or "L120-L128", for the end of a link. */
export const rangeHash = (r: LogRange, prefix = "L") => (r.from === r.to ? `${prefix}${r.from}` : `${prefix}${r.from}-${prefix}${r.to}`);

/** Reads what `rangeHash` wrote, with or without "#". Null when it is something else. */
export function parseRangeHash(hash: string, prefix = "L"): LogRange | null {
  const p = escaped(prefix);
  const m = new RegExp(`^#?${p}(\\d+)(?:-(?:${p})?(\\d+))?$`).exec(hash);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return { from: Math.min(a, b), to: Math.max(a, b) };
}

/** A line as text for the clipboard or a file: time in UTC, level, source, message. */
export function lineText(line: LogLine): string {
  const at = writtenAt(line);
  return [at !== undefined && new Date(at).toISOString(), line.level?.toUpperCase().padEnd(5), said(line)].filter(Boolean).join(" ");
}
