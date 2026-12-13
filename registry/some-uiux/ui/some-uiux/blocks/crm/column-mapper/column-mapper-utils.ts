import { DEFAULT_REQUIRED, defaultDateOrder, fieldsInWords, longDate, normalizePhone, parseDate, phoneFixLabel, undecided } from "../import-core";
import type { ColumnMapping, DateOrder, PhoneFix, SourceColumn, TargetField } from "../import-core";

/**
 * column-mapper / utils: the sentences and small lookups of the mapping step, as pure functions.
 */

export const IGNORE = "__ignore";
export const CREATE = "__create";

/** "9 of 10 columns decided": how many columns have a field or are marked "Don't import", and how many still need the person. */
export function decidedLine(mapping: ColumnMapping[]): { text: string; open: number } {
  const open = undecided(mapping).length;
  return { text: `${mapping.length - open} of ${mapping.length} columns decided${open ? ` · ${open} ${open === 1 ? "needs" : "need"} you` : ""}`, open };
}

/** The required groups as a checklist: each one done or missing, in words. */
export function requiredChecklist(mapping: ColumnMapping[], fields: TargetField[], required: string[][] = DEFAULT_REQUIRED): { text: string; done: boolean }[] {
  const mapped = new Set(mapping.filter((m) => m.field).map((m) => m.field));
  return required
    .map((g) => g.map((k) => fields.find((f) => f.key === k)).filter((f): f is TargetField => !!f))
    .filter((g) => g.length)
    .map((g) => ({ text: fieldsInWords(g), done: g.some((f) => mapped.has(f.key)) }));
}

/** The first samples of a phone column as they are in the file and as they will be saved. */
export function phoneRows(column: SourceColumn, country: string): { before: string; after: string }[] {
  return column.samples.map((before) => ({ before, after: normalizePhone(before, country).display }));
}

/** The phone fixes that touched at least one value, as chips: "16 had 84 without +". */
export function fixChips(fixes: Record<PhoneFix, number> | undefined, country: string | undefined): { key: PhoneFix; text: string }[] {
  if (!fixes) return [];
  return (["no-plus", "zero", "prefix"] as const).filter((k) => fixes[k] > 0).map((key) => ({ key, text: `${fixes[key].toLocaleString("en-US")} ${phoneFixLabel(key, country)}` }));
}

/** What the day/month switch says about the first date: "01/01/2026 reads as 1 January 2026". */
export function dateReading(column: SourceColumn, order: DateOrder): string | null {
  const sample = column.samples.find((s) => parseDate(s, order));
  const parsed = sample ? parseDate(sample, order) : null;
  return sample && parsed ? `${sample} reads as ${longDate(parsed)}` : null;
}

/** The order a column reads in: the mapping's, else the one its dates imply, else the country's. */
export const orderOf = (mapping: ColumnMapping, column: SourceColumn, country?: string): DateOrder => mapping.dateOrder ?? defaultDateOrder(column, { country });
