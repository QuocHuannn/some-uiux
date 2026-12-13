import { decodeAsWestern, decodeBytes, detectEncoding, tcvn3ToUnicode, vniToUnicode } from "./encoding";
import { DEFAULT_LIMITS } from "./types";
import type { LegacyFont, LegacySample, NotImported, ReadConfig, ReadOptions, ReadResult, Separator, SourceColumn, Table } from "./types";
import { dateShape, isEmail, looksLikePhone } from "./values";

/**
 * import-core / csv: a CSV, TSV or TXT file to a Table. Guesses the encoding, the separator and the header, and
 * keeps the record number of every row, so "row 117" means the same thing in the file and on screen.
 */

export const SEPARATOR_LABELS: Record<Separator, string> = { ",": "Comma", ";": "Semicolon", "\t": "Tab", "|": "Pipe" };
/** "comma separated". */
export const SEPARATOR_SENTENCE: Record<Separator, string> = { ",": "comma separated", ";": "semicolon separated", "\t": "tab separated", "|": "pipe separated" };
const SEPARATORS: Separator[] = [",", ";", "\t", "|"];

/** Split text into records of fields, quote-aware (a quoted field may hold the separator, a newline and "" for a quote). */
export function parseRecords(text: string, separator: Separator): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let started = false;
  const end = () => {
    record.push(field);
    records.push(record);
    record = [];
    field = "";
    started = false;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"' && field === "") {
      quoted = true;
      started = true;
    } else if (c === separator) {
      record.push(field);
      field = "";
      started = true;
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      end();
    } else {
      field += c;
      started = true;
    }
  }
  if (started || field !== "" || record.length) end();
  return records;
}

/** The separator that splits the first records into the same number of fields, most of them. */
export function guessSeparator(text: string): Separator {
  const sample = text.slice(0, 64 * 1024);
  let best: Separator = ",";
  let bestScore = 0;
  for (const sep of SEPARATORS) {
    const records = parseRecords(sample, sep).slice(0, 30);
    // A cut sample ends mid-record: leave the last one out.
    const counts = (text.length > sample.length ? records.slice(0, -1) : records).map((r) => r.length);
    if (!counts.length || counts[0] < 2) continue;
    const mode = counts[0];
    const score = (counts.filter((n) => n === mode).length / counts.length) * mode;
    if (score > bestScore) {
      best = sep;
      bestScore = score;
    }
  }
  return best;
}

const dataLike = (v: string) => isEmail(v) || looksLikePhone(v) || dateShape(v) !== "invalid" || /^[\d.,\s]+$/.test(v.trim());

/** Whether the first record is a header: every cell is text and none reads as data, and the cells differ. */
export function guessHeader(records: string[][]): boolean {
  const first = records[0];
  if (!first) return false;
  const cells = first.map((c) => c.trim());
  if (cells.some((c) => c === "") && cells.every((c) => c === "")) return false;
  if (cells.some((c) => c !== "" && dataLike(c))) return false;
  return new Set(cells.filter(Boolean).map((c) => c.toLowerCase())).size === cells.filter(Boolean).length;
}

/** Build a Table from records. The header is `header` if given, else guessed. Blank records are dropped but still counted in `lines`. */
export function buildTable(records: string[][], header?: boolean): Table {
  const hasHeader = header ?? guessHeader(records);
  const width = records.reduce((n, r) => Math.max(n, r.length), 0);
  const columns = Array.from({ length: width }, (_, i) => (hasHeader ? (records[0][i] ?? "").trim() : "") || `Column ${i + 1}`);
  const rows: string[][] = [];
  const lines: number[] = [];
  records.forEach((r, i) => {
    if (hasHeader && i === 0) return;
    if (r.every((c) => c.trim() === "")) return;
    rows.push(Array.from({ length: width }, (_, k) => r[k] ?? ""));
    lines.push(i + 1);
  });
  return { columns, rows, lines, hasHeader };
}

/** Parse text into a Table, guessing whatever `opts` leaves out. */
export function parseTable(text: string, opts: ReadOptions = {}): { table: Table; separator: Separator } {
  const separator = opts.separator ?? guessSeparator(text);
  return { table: buildTable(parseRecords(text, separator), opts.header), separator };
}

/** A few names of a file in an old font, as they show and as they read. */
function legacySamples(text: string, separator: Separator, font: LegacyFont): LegacySample[] {
  const convert = font === "tcvn3" ? tcvn3ToUnicode : vniToUnicode;
  const seen = new Set<string>();
  const out: LegacySample[] = [];
  for (const record of parseRecords(text, separator).slice(1, 200)) {
    for (const cell of record) {
      const before = cell.trim();
      if (!/[\u0080-\u00ff]/.test(before) || seen.has(before)) continue;
      seen.add(before);
      out.push({ before, after: convert(before).normalize("NFC") });
      if (out.length === 3) return out;
    }
  }
  return out;
}

/**
 * Read a file. Without `opts` it guesses the encoding (UTF-8, UTF-16, Windows-1258 or 1252; for locale "vi" also the old fonts), the
 * separator and the header. A file in an old font comes back as "legacy-font" with the names before and after, until
 * the caller reads it again with `{ encoding: "tcvn3" | "vni" }`.
 */
export async function readFile(file: File, opts: ReadOptions = {}, config: ReadConfig = {}): Promise<ReadResult> {
  const limits = config.limits ?? DEFAULT_LIMITS;
  const size = file.size;
  if (size > limits.bytes) return { status: "too-large", size, limits };
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return { status: "unreadable", size, reason: "The browser could not open the file." };
  }
  if (!bytes.length) return { status: "unreadable", size, reason: "The file is empty." };
  const detected = detectEncoding(bytes, config.locale);
  if (detected.legacy && !opts.encoding) {
    const western = decodeAsWestern(bytes);
    return { status: "legacy-font", size, font: detected.legacy, samples: legacySamples(western, guessSeparator(western), detected.legacy) };
  }
  const encoding = opts.encoding ?? detected.encoding;
  let text: string;
  try {
    text = decodeBytes(bytes, encoding);
  } catch {
    return { status: "unreadable", size, reason: "The file is not text in this encoding." };
  }
  if ((text.match(/\ufffd/g)?.length ?? 0) > text.length / 50) return { status: "unreadable", size, reason: "The text does not read in this encoding." };
  const { table, separator } = parseTable(text, opts);
  if (!table.columns.length || (!table.rows.length && !table.hasHeader)) return { status: "unreadable", size, reason: "The file has no rows." };
  if (table.rows.length > limits.rows) return { status: "too-large", size, rows: table.rows.length, limits };
  const converted = encoding === "tcvn3" || encoding === "vni" ? encoding : undefined;
  return { status: "ok", table, size, encoding, separator, header: table.hasHeader, converted };
}

/** The columns of a table for mapping: header, a few sample values and what the values look like. */
export function columnsOf(table: Table, sampleCount = 3): SourceColumn[] {
  return table.columns.map((header, index) => {
    const samples: string[] = [];
    let filled = 0;
    let email = 0;
    let phone = 0;
    let date = 0;
    const shapes = { dmy: 0, mdy: 0, either: 0 };
    for (const row of table.rows) {
      const v = (row[index] ?? "").trim();
      if (!v) continue;
      filled++;
      if (samples.length < sampleCount && !samples.includes(v)) samples.push(v);
      if (isEmail(v)) email++;
      else if (looksLikePhone(v)) phone++;
      else {
        const shape = dateShape(v);
        if (shape !== "invalid") date++;
        if (shape === "dmy" || shape === "mdy" || shape === "either") shapes[shape]++;
      }
    }
    const dateOrder = shapes.dmy && shapes.mdy ? "mixed" : shapes.dmy ? "dmy" : shapes.mdy ? "mdy" : shapes.either ? "ambiguous" : null;
    return { index, header, samples, filled, looks: { email, phone, date }, dateOrder };
  });
}

const quote = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/**
 * The rows that were not imported as a CSV: the original columns and a "Reason" column, so the file can be fixed and
 * imported again. Starts with a BOM so Excel reads the accents.
 */
export function errorFile(table: Table, rows: NotImported[]): string {
  const byLine = new Map<number, string>();
  for (const r of rows) byLine.set(r.line, byLine.has(r.line) ? `${byLine.get(r.line)}; ${r.reason}` : r.reason);
  const lines = [[...table.columns, "Reason"].map(quote).join(",")];
  table.lines.forEach((line, i) => {
    const reason = byLine.get(line);
    if (reason !== undefined) lines.push([...table.rows[i], reason].map(quote).join(","));
  });
  return "\ufeff" + lines.join("\r\n") + "\r\n";
}
