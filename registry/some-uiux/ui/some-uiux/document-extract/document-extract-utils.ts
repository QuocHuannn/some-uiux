/**
 * Pure parts of Document Extract: the types of the contract with your model call, value kinds (formatting, typing,
 * the IBAN and date checks), the typed record, the JSON schema, and the cross-value check totalMatchesRows.
 */

export type FieldKind = "text" | "date" | "amount" | "code" | "id" | "table";
export type ColumnKind = Exclude<FieldKind, "table">;

export interface ColumnDef {
  id: string;
  label: string;
  /** Default "text". */
  kind?: ColumnKind;
}

export interface FieldDef {
  id: string;
  label: string;
  kind: FieldKind;
  /** A required field that is not found is counted and listed as missing. */
  required?: boolean;
  /** Only for kind "table". */
  columns?: ColumnDef[];
}

export interface ExtractSchema {
  fields: FieldDef[];
}

export interface ExtractDocument {
  name: string;
  /** Number of pages. Default 1. */
  pages?: number;
}

/** Where a value was read: a page (1-based) and a box normalised to it (0 to 1). */
export interface SourceBox {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ExtractValue = string | number | null;

export interface ValueEvent {
  /** The field id, or table.row.column for a cell, such as items.0.total. */
  path: string;
  value: ExtractValue;
  /** 0 to 1. */
  confidence: number;
  source?: SourceBox;
  /** Why the value is doubtful. Any reason flags it. */
  reason?: string;
}
export interface UsageEvent {
  usage: { cost?: number };
}
export type ExtractEvent = ValueEvent | UsageEvent;

export const isUsage = (e: ExtractEvent): e is UsageEvent => "usage" in e;

/** What one path holds: the value as the model gave it, and what a person did with it. */
export interface Entry {
  path: string;
  value: ExtractValue;
  confidence: number;
  source?: SourceBox;
  reason?: string;
  /** A person confirmed it, or changed it. */
  decision?: "confirmed" | "edited";
  /** The model's value, kept when a person changed it. */
  original?: ExtractValue;
}

export type TypedValue = string | number | null;
export type Row = Record<string, TypedValue>;
export type TypedRecord = Record<string, TypedValue | Row[]>;

/** What checks() sees when a run ends. */
export interface ExtractState {
  schema: ExtractSchema;
  currency: string;
  /** Every value by path, as read. */
  values: Record<string, Entry>;
  /** The typed record built from them. */
  record: TypedRecord;
}
export type Checks = (state: ExtractState) => Record<string, string>;

/* ── Values ── */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** An ISO date (YYYY-MM-DD) that exists on the calendar. */
export function isIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!));
  return d.getUTCFullYear() === +m[1]! && d.getUTCMonth() === +m[2]! - 1 && d.getUTCDate() === +m[3]!;
}

/** A date as ISO when it can be read: ISO itself, or what Date understands ("31 Oct 2026"). Otherwise null. */
export function toIsoDate(raw: string): string | null {
  const s = raw.trim();
  if (isIsoDate(s)) return s;
  const t = Date.parse(`${s} UTC`);
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
}

/** The number in an amount: 1152, "1152", "$1,152.00". Null when there is none. */
export function toAmount(raw: ExtractValue): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (raw === null) return null;
  const s = raw.replace(/[^\d.,-]/g, "");
  if (!s) return null;
  // "1.152,00" (comma decimals) or "1,152.00".
  const comma = s.lastIndexOf(",");
  const dot = s.lastIndexOf(".");
  const n = Number(comma > dot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** An IBAN without spaces, upper case. */
export const normalizeId = (raw: string) => raw.replace(/\s+/g, "").toUpperCase();

/** The check digits of an IBAN (ISO 13616, mod 97). */
export function ibanValid(raw: string): boolean {
  const s = normalizeId(raw);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(s)) return false;
  const moved = s.slice(4) + s.slice(0, 4);
  let rest = 0;
  for (const ch of moved) {
    const part = ch >= "A" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of part) rest = (rest * 10 + +digit) % 97;
  }
  return rest === 1;
}

export function formatAmount(n: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

/** A value for people: dates as "31 Oct 2026", amounts in the currency, an IBAN in groups of four. */
export function formatValue(kind: ColumnKind, value: ExtractValue, currency: string): string {
  if (value === null || value === "") return "";
  if (kind === "amount") {
    const n = toAmount(value);
    return n === null ? String(value) : formatAmount(n, currency);
  }
  if (kind === "date") {
    const iso = toIsoDate(String(value));
    if (!iso) return String(value);
    const [y, m, d] = iso.split("-");
    return `${+d!} ${MONTHS[+m! - 1]} ${y}`;
  }
  if (kind === "id") return normalizeId(String(value)).replace(/(.{4})/g, "$1 ").trim();
  return String(value);
}

/** The typed value of a read value: amounts as numbers, dates as ISO, an IBAN without spaces. */
export function typeValue(kind: ColumnKind, value: ExtractValue): TypedValue {
  if (value === null || value === "") return null;
  if (kind === "amount") return toAmount(value);
  if (kind === "date") return toIsoDate(String(value)) ?? String(value);
  if (kind === "id") return normalizeId(String(value));
  return String(value);
}

/** Why a value cannot be right, from its kind alone. */
export function kindProblem(kind: ColumnKind, value: ExtractValue): string | undefined {
  if (value === null || value === "") return undefined;
  if (kind === "date" && toIsoDate(String(value)) === null) return "This is not a date that exists. Compare with the page.";
  if (kind === "id" && !ibanValid(String(value))) return "The check digits do not match. Compare with the page.";
  if (kind === "amount" && toAmount(value) === null) return "This is not an amount. Compare with the page.";
  return undefined;
}

/* ── Paths and the record ── */

export const columnsOf = (f: FieldDef): ColumnDef[] => f.columns ?? [];

/** Row numbers a table has values for, in order. */
export function rowsOf(values: Record<string, Entry>, id: string): number[] {
  const rows = new Set<number>();
  for (const p of Object.keys(values)) {
    if (!p.startsWith(`${id}.`)) continue;
    const row = Number(p.split(".")[1]);
    if (Number.isInteger(row)) rows.add(row);
  }
  return [...rows].sort((a, b) => a - b);
}

/** The field a path belongs to. */
export const fieldOf = (schema: ExtractSchema, path: string): FieldDef | undefined => schema.fields.find((f) => f.id === path || path.startsWith(`${f.id}.`));

export function buildRecord(schema: ExtractSchema, values: Record<string, Entry>): TypedRecord {
  const record: TypedRecord = {};
  for (const f of schema.fields) {
    if (f.kind === "table") {
      record[f.id] = rowsOf(values, f.id).map((i) => {
        const row: Row = {};
        for (const c of columnsOf(f)) {
          const e = values[`${f.id}.${i}.${c.id}`];
          row[c.id] = e ? typeValue(c.kind ?? "text", e.value) : null;
        }
        return row;
      });
    } else {
      const e = values[f.id];
      record[f.id] = e ? typeValue(f.kind, e.value) : null;
    }
  }
  return record;
}

/** The schema as JSON Schema (draft 2020-12), the Schema tab. */
export function toJsonSchema(doc: ExtractDocument, schema: ExtractSchema): Record<string, unknown> {
  const prop = (kind: ColumnKind, label: string): Record<string, unknown> => {
    if (kind === "amount") return { type: "number", title: label };
    if (kind === "date") return { type: "string", format: "date", title: label };
    if (kind === "id") return { type: "string", pattern: "^[A-Z]{2}\\d{2}[A-Z0-9]{8,30}$", title: label };
    return { type: "string", title: label };
  };
  const properties: Record<string, unknown> = {};
  for (const f of schema.fields) {
    if (f.kind === "table") {
      properties[f.id] = {
        type: "array",
        title: f.label,
        items: { type: "object", properties: Object.fromEntries(columnsOf(f).map((c) => [c.id, prop(c.kind ?? "text", c.label)])) },
      };
    } else properties[f.id] = prop(f.kind, f.label);
  }
  const required = schema.fields.filter((f) => f.required).map((f) => f.id);
  return { $schema: "https://json-schema.org/draft/2020-12/schema", title: doc.name, type: "object", properties, ...(required.length ? { required } : {}) };
}

/* ── Checks ── */

/**
 * A check across values: a total that must equal the sum of the rows of a table. `table` is the table field id,
 * `column` the column to add up and `total` the field that holds the total. Flags the total.
 */
export function totalMatchesRows(table: string, column: string, total: string): Checks {
  return (state) => {
    const rows = rowsOf(state.values, table);
    const t = state.values[total];
    if (!rows.length || !t) return {};
    const sum = rows.reduce((n, i) => n + (toAmount(state.values[`${table}.${i}.${column}`]?.value ?? null) ?? 0), 0);
    const stated = toAmount(t.value);
    if (stated === null || Math.abs(sum - stated) < 0.005) return {};
    return { [total]: `The rows add up to ${formatAmount(sum, state.currency)}, but the total says ${formatAmount(stated, state.currency)}.` };
  };
}

/** Why an entry is flagged, or undefined: a reason from the model, a failed kind check, a cross check, or a confidence under the threshold. */
export function flagReason(entry: Entry, kind: ColumnKind, threshold: number, crossCheck?: string): string | undefined {
  if (entry.decision) return undefined;
  const given = entry.reason ?? crossCheck ?? kindProblem(kind, entry.value);
  if (given) return given;
  if (entry.confidence < threshold) return "The model is not sure about this one. Compare with the page.";
  return undefined;
}

export const percent = (c: number) => `${Math.round(Math.min(1, Math.max(0, c)) * 100)}%`;
