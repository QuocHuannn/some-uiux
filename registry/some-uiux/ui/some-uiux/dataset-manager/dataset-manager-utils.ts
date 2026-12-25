import { dateText } from "@/lib/some-uiux/utils";

export type MetaValue = string | number | boolean;
export type Metadata = Record<string, MetaValue>;

/** One saved state of a row. Versions are numbered from 1, oldest first. */
export interface DatasetRowVersion {
  version: number;
  input: string;
  expected?: string;
  metadata?: Metadata;
  /** ISO time the version was saved. */
  updatedAt: string;
  author?: string;
}

export type RowSource = "upload" | "trace" | "manual";

/** A test case: what goes in, what a good answer looks like, and free-form metadata. */
export interface DatasetRow {
  id: string;
  input: string;
  expected?: string;
  metadata?: Metadata;
  /** ISO time of the last change. */
  updatedAt: string;
  /** Where the row came from. */
  source?: RowSource;
  /** The trace it was copied from, for source "trace". */
  traceId?: string;
  /** Earlier versions, oldest first, without the current one. */
  history?: DatasetRowVersion[];
}

export interface Dataset {
  id: string;
  name: string;
  description?: string;
  rows: DatasetRow[];
  /** ISO time of the last change to any row. */
  updatedAt: string;
  /** How many eval suites read this dataset. */
  usedBy?: number;
}

/** A finished trace that can become a row. */
export interface TraceCandidate {
  id: string;
  title: string;
  input: string;
  output: string;
  /** ISO time. */
  createdAt: string;
  model?: string;
}

export type ColumnRole = "input" | "expected" | "metadata" | "skip";
export type UploadFormat = "csv" | "jsonl" | "json";
export type ExportFormat = "csv" | "jsonl";

export interface ParsedUpload {
  format: UploadFormat;
  columns: string[];
  records: Record<string, string>[];
}

/*
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/dataset/{dataset-upload.tsx,datapoint-version-selector.tsx}
 * @95cc998f7ea7. Modified by some-uiux.
 *
 * Pure helpers for DatasetManager: the row and version model, CSV / JSONL / JSON parsing for an upload with a column
 * preview, guessing what each column is, and the export formats. No React, safe on a server.
 */

/** Every version of a row, oldest first, the current one last. */
export function rowVersions(row: DatasetRow): DatasetRowVersion[] {
  const history = row.history ?? [];
  const current: DatasetRowVersion = { version: history.length + 1, input: row.input, expected: row.expected, metadata: row.metadata, updatedAt: row.updatedAt };
  return [...history, current];
}

/** Saves `next` as a new version: the current state moves into the history. */
export function saveVersion(row: DatasetRow, next: { input: string; expected?: string; metadata?: Metadata }, at: string): DatasetRow {
  const versions = rowVersions(row);
  const current = versions[versions.length - 1]!;
  return { ...row, ...next, updatedAt: at, history: [...(row.history ?? []), current] };
}

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and line breaks inside quotes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw new Error("A quoted field never closes. Check for a stray \" in the file.");
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

const asText = (v: unknown): string => (v === null || v === undefined ? "" : typeof v === "string" ? v : typeof v === "object" ? JSON.stringify(v) : String(v));

function fromObjects(list: unknown[], format: UploadFormat, where: (i: number) => string): ParsedUpload {
  const columns: string[] = [];
  const records = list.map((item, i) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(`${where(i)} is not an object.`);
    const rec: Record<string, string> = {};
    for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
      if (!columns.includes(k)) columns.push(k);
      rec[k] = asText(v);
    }
    return rec;
  });
  return { format, columns, records };
}

/** Reads an uploaded file's text by its extension. Throws an Error with a message a person can act on. */
export function parseUpload(fileName: string, text: string): ParsedUpload {
  const ext = fileName.toLowerCase().split(".").pop();
  if (!text.trim()) throw new Error("The file is empty.");
  if (ext === "jsonl" || ext === "ndjson") {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const list = lines.map((l, i) => {
      try {
        return JSON.parse(l) as unknown;
      } catch {
        throw new Error(`Line ${i + 1} is not valid JSON.`);
      }
    });
    return fromObjects(list, "jsonl", (i) => `Line ${i + 1}`);
  }
  if (ext === "json") {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("The file is not valid JSON.");
    }
    if (!Array.isArray(data)) throw new Error("A JSON file needs a list of objects at the top level.");
    return fromObjects(data, "json", (i) => `Item ${i + 1}`);
  }
  if (ext === "csv") {
    const table = parseCsv(text);
    const [head, ...body] = table;
    if (!head || !body.length) throw new Error("The file needs a header row and at least one row of data.");
    const columns = head.map((h, i) => h.trim() || `column_${i + 1}`);
    const records = body.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i] ?? ""])));
    return { format: "csv", columns, records };
  }
  throw new Error("Use a .csv, .jsonl or .json file.");
}

const INPUT_NAMES = /^(input|inputs|question|prompt|query|message|user|data)$/i;
const EXPECTED_NAMES = /^(expected|expected_output|answer|target|ideal|reference|label|output|gold)$/i;

/** A first guess at what each column is: the first input-like name is the input, the first answer-like name is the expected output. */
export function guessRoles(columns: string[]): Record<string, ColumnRole> {
  const roles: Record<string, ColumnRole> = {};
  let input = columns.find((c) => INPUT_NAMES.test(c.trim()));
  const expected = columns.find((c) => c !== input && EXPECTED_NAMES.test(c.trim()));
  if (!input) input = columns.find((c) => c !== expected);
  for (const c of columns) roles[c] = c === input ? "input" : c === expected ? "expected" : /^(id|_id|row|index)$/i.test(c.trim()) ? "skip" : "metadata";
  return roles;
}

/** Why the mapping cannot be imported yet, or null when it can. */
export function mappingProblem(roles: Record<string, ColumnRole>): string | null {
  const values = Object.values(roles);
  const inputs = values.filter((r) => r === "input").length;
  if (inputs === 0) return "Pick the column that holds the input.";
  if (inputs > 1) return "Only one column can be the input.";
  if (values.filter((r) => r === "expected").length > 1) return "Only one column can be the expected output.";
  return null;
}

/** Turns a metadata cell into a number or boolean when it plainly is one and nothing would be lost. */
export function metaValue(v: string): MetaValue {
  const t = v.trim();
  if (t === "true" || t === "false") return t === "true";
  // Only when the number prints back the same, so "02134", "007" and "1.10" stay text.
  if (t !== "" && Number.isFinite(Number(t)) && String(Number(t)) === t) return Number(t);
  return v;
}

/** Rows from the mapped records. Records with an empty input are left out and counted. */
export function toRows(parsed: ParsedUpload, roles: Record<string, ColumnRole>, at: string, nextId: () => string): { rows: DatasetRow[]; skipped: number } {
  const inputCol = parsed.columns.find((c) => roles[c] === "input");
  const expectedCol = parsed.columns.find((c) => roles[c] === "expected");
  const metaCols = parsed.columns.filter((c) => roles[c] === "metadata");
  const rows: DatasetRow[] = [];
  let skipped = 0;
  for (const rec of parsed.records) {
    const input = inputCol ? (rec[inputCol] ?? "").trim() : "";
    if (!input) {
      skipped++;
      continue;
    }
    const metadata: Metadata = {};
    for (const c of metaCols) if ((rec[c] ?? "") !== "") metadata[c] = metaValue(rec[c]!);
    const expected = expectedCol ? (rec[expectedCol] ?? "").trim() : "";
    rows.push({ id: nextId(), input, expected: expected || undefined, metadata: Object.keys(metadata).length ? metadata : undefined, updatedAt: at, source: "upload" });
  }
  return { rows, skipped };
}

const csvCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** The rows as a file: CSV with input, expected and one column per metadata key, or JSONL with one object per row. */
export function exportRows(rows: DatasetRow[], format: ExportFormat): string {
  if (format === "jsonl") return rows.map((r) => JSON.stringify({ id: r.id, input: r.input, expected: r.expected ?? null, metadata: r.metadata ?? {} })).join("\n") + (rows.length ? "\n" : "");
  const keys: string[] = [];
  for (const r of rows) for (const k of Object.keys(r.metadata ?? {})) if (!keys.includes(k)) keys.push(k);
  const head = ["id", "input", "expected", ...keys].map(csvCell).join(",");
  const body = rows.map((r) => [r.id, r.input, r.expected ?? "", ...keys.map((k) => (r.metadata?.[k] === undefined ? "" : String(r.metadata[k])))].map(csvCell).join(","));
  return [head, ...body].join("\r\n") + "\r\n";
}

/** A starter CSV a person can fill in. */
export const TEMPLATE_CSV = 'input,expected,topic\r\n"How do I change my plan?","Open Settings, then Billing, and pick a plan.",billing\r\n';

/** Parses the metadata editor's text: a JSON object of strings, numbers and booleans, or empty. */
export function parseMetadata(text: string): { ok: true; value: Metadata | undefined } | { ok: false; error: string } {
  if (!text.trim()) return { ok: true, value: undefined };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "Not valid JSON." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Metadata must be a JSON object, like {\"topic\": \"billing\"}." };
  for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
    if (!["string", "number", "boolean"].includes(typeof v)) return { ok: false, error: `"${k}" must be text, a number or true / false.` };
  }
  const value = data as Metadata;
  return { ok: true, value: Object.keys(value).length ? value : undefined };
}

/** Rows whose input, expected output or metadata contains the query (case-insensitive). */
export function filterRows(rows: DatasetRow[], query: string): DatasetRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) => r.input.toLowerCase().includes(q) || (r.expected ?? "").toLowerCase().includes(q) || Object.entries(r.metadata ?? {}).some(([k, v]) => `${k}:${v}`.toLowerCase().includes(q)));
}

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const DATE_TIME = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });

/** "Dec 9, 2026", the same on the server and in every browser (UTC). */
export const formatDate = (iso: string) => DATE.format(new Date(iso));
/** "Dec 9, 14:05" in UTC. */
export const formatDateTime = (iso: string) => `${dateText(DATE_TIME, new Date(iso))} UTC`;
