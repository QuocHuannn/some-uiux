import { ENCODING_LABELS, SEPARATOR_LABELS, SEPARATOR_SENTENCE } from "../import-core";
import type { EncodingId, ImportLimits, ReadResult, Separator } from "../import-core";

/**
 * import-upload / utils: the words and numbers of the upload step, as pure functions.
 */

/** "19 KB", "1.4 MB", "212 B". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`;
}

/** "156 rows", "1 row". */
export const countWord = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** "19 KB · 156 rows · 10 columns · comma separated". */
export function summaryLine(read: Extract<ReadResult, { status: "ok" }>): string {
  return [formatSize(read.size), countWord(read.table.rows.length, "row"), countWord(read.table.columns.length, "column"), SEPARATOR_SENTENCE[read.separator]].join(" · ");
}

/** "Read as UTF-8": which encoding the text was read in, and from which old font it was converted. */
export function encodingLine(read: Extract<ReadResult, { status: "ok" }>): string {
  const label = ENCODING_LABELS[read.encoding].replace(/ \(.*\)$/, "");
  return read.converted ? `Converted from ${label}` : `Read as ${label}`;
}

/** What to tell the person when a file is over the limits. */
export function tooLargeText(size: number, rows: number | undefined, limits: ImportLimits): string {
  const mb = (n: number) => `${Math.round(n / (1024 * 1024))} MB`;
  const what = rows !== undefined && size <= limits.bytes ? `${rows.toLocaleString("en-US")} rows; the limit is ${limits.rows.toLocaleString("en-US")}` : `${formatSize(size)}; the limit is ${mb(limits.bytes)}`;
  return `This file has ${what}. Choose a smaller file, or import it on the server.`;
}

export const ENCODING_OPTIONS = (Object.keys(ENCODING_LABELS) as EncodingId[]).map((value) => ({ value, label: ENCODING_LABELS[value] }));
export const SEPARATOR_OPTIONS = (Object.keys(SEPARATOR_LABELS) as Separator[]).map((value) => ({ value, label: SEPARATOR_LABELS[value] }));

/** Whether a file name matches an `accept` list like ".csv,.tsv,.txt" (a name or a MIME type). */
export function accepts(accept: string, file: { name: string; type?: string }): boolean {
  const parts = accept.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);
  if (!parts.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  return parts.some((p) => (p.startsWith(".") ? name.endsWith(p) : p.endsWith("/*") ? type.startsWith(p.slice(0, -1)) : type === p));
}
