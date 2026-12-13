import type { ColumnMapping, DateOrder, MappingReason, SourceColumn, TargetField } from "./types";
import { words } from "./values";

/**
 * import-core / fields: the fields of a contact and the guess of which column goes where.
 * Every guess says why, and the ones worth a second look say so.
 */

/** Lead sources a trade show list uses. */
export const LEAD_SOURCES = ["Trade show", "Referral", "Website", "Partner", "Cold outreach", "Other"];

/** The usual fields of a contact, each with English and Vietnamese synonyms. */
export const CONTACT_FIELDS: TargetField[] = [
  { key: "name", label: "Full name", type: "text", short: "name", synonyms: ["name", "contact", "contact name", "customer", "customer name", "client", "ho ten", "ho va ten", "ten", "ten khach hang", "khach hang"] },
  { key: "email", label: "Email", type: "email", synonyms: ["e-mail", "e mail", "email address", "e-mail address", "mail", "work email", "dia chi email", "thu dien tu"] },
  { key: "phone", label: "Phone", type: "phone", synonyms: ["mobile", "cell", "tel", "telephone", "phone number", "mobile phone", "so dien thoai", "dien thoai", "sdt", "dt", "di dong"] },
  { key: "company", label: "Company", type: "text", synonyms: ["company name", "organization", "organisation", "employer", "account", "business", "cong ty", "ten cong ty", "don vi"] },
  { key: "title", label: "Job title", type: "text", synonyms: ["position", "role", "job", "chuc vu", "chuc danh"] },
  { key: "source", label: "Lead source", type: "select", options: LEAD_SOURCES, synonyms: ["source", "channel", "origin", "nguon", "nguon khach"] },
  { key: "owner", label: "Owner", type: "owner", synonyms: ["contact owner", "account owner", "assigned to", "assignee", "sales rep", "rep", "phu trach", "nguoi phu trach", "nhan vien phu trach"] },
  { key: "created", label: "Created date", type: "date", synonyms: ["date added", "created", "created at", "date created", "added on", "ngay tao", "ngay nhap"] },
  { key: "notes", label: "Notes", type: "text", synonyms: ["note", "comment", "comments", "remarks", "ghi chu", "mo ta"] },
  { key: "code", label: "Customer code", type: "text", synonyms: ["customer id", "customer number", "client code", "client id", "account number", "ma kh", "ma khach hang", "ma"] },
];

/** The fields of which one must be mapped. */
export const DEFAULT_REQUIRED: string[][] = [["email", "name", "firstName"]];

export const REASON_TEXT: Record<MappingReason, string> = {
  "same-name": "Same name",
  synonym: "Synonym",
  saved: "Mapped like last time",
  content: "",
  chosen: "Chosen by you",
  none: "Matches no field: create one or choose Don't import",
};

/** The key a header is saved under, so the same header maps the same way next time. */
export const headerKey = (header: string) => words(header);

export interface SuggestOptions {
  /** headerKey(header) -> field key, or "" for Don't import: what was chosen last time. */
  saved?: Record<string, string>;
  locale?: string;
  country?: string;
}

/** How a column of ambiguous dates reads when nobody said: day first, except in the US, and where nothing is known. */
export function defaultDateOrder(column: SourceColumn | undefined, opts: { locale?: string; country?: string } = {}): DateOrder {
  if (column?.dateOrder === "dmy" || column?.dateOrder === "mdy") return column.dateOrder;
  const country = (opts.country ?? "").toUpperCase();
  if (country) return country === "US" || country === "PH" ? "mdy" : "dmy";
  return (opts.locale ?? "").toLowerCase().startsWith("en-us") || !opts.locale ? "mdy" : "dmy";
}

const share = (n: number, of: number) => (of ? n / of : 0);

/** The field a column's values point to, when its header does not say: mostly emails, phone numbers or dates, and a free field of that type. */
function contentGuess(column: SourceColumn, fields: TargetField[], taken: Set<string>): TargetField | undefined {
  const type = (["email", "phone", "date"] as const).find((t) => share(column.looks[t], column.filled) >= 0.8);
  return type ? fields.find((f) => f.type === type && !taken.has(f.key)) : undefined;
}

/** The text of a guess: the reason it was made. */
export function reasonText(mapping: ColumnMapping, fields: TargetField[] = []): string {
  if (mapping.reason === "content") {
    const type = fields.find((f) => f.key === mapping.field)?.type;
    return type === "email" ? "Looks like email addresses" : type === "date" ? "Looks like dates" : "Looks like phone numbers";
  }
  return REASON_TEXT[mapping.reason];
}

/**
 * Guess where every column goes. In order: what was saved last time, the same name as a field, a synonym, then what the
 * values look like. A field is used by one column only; a column nothing fits stays undecided.
 */
export function suggestMapping(columns: SourceColumn[], fields: TargetField[], opts: SuggestOptions = {}): ColumnMapping[] {
  const byName = new Map<string, TargetField>();
  const bySynonym = new Map<string, TargetField>();
  for (const f of fields) {
    byName.set(words(f.key), f);
    byName.set(words(f.label), f);
    for (const s of f.synonyms ?? []) bySynonym.set(words(s), f);
  }
  const taken = new Set<string>();
  const out: ColumnMapping[] = columns.map((c) => ({ column: c.index, field: null, reason: "none" }));
  const set = (i: number, field: TargetField | null, reason: MappingReason, needsCheck = false) => {
    const column = columns[i];
    const m: ColumnMapping = { column: column.index, field: field?.key ?? null, reason, ...(needsCheck && { needsCheck }) };
    if (field) taken.add(field.key);
    if (field?.type === "date") m.dateOrder = defaultDateOrder(column, opts);
    out[i] = m;
  };
  const pass = (find: (column: SourceColumn) => { field: TargetField | null; ignore?: boolean } | undefined, reason: MappingReason) => {
    columns.forEach((column, i) => {
      if (out[i].field || out[i].ignore) return;
      const hit = find(column);
      if (!hit) return;
      if (hit.ignore) out[i] = { column: column.index, field: null, ignore: true, reason };
      else if (hit.field && !taken.has(hit.field.key)) set(i, hit.field, reason);
    });
  };
  const saved = opts.saved ?? {};
  pass((c) => {
    const key = headerKey(c.header);
    if (!(key in saved)) return undefined;
    return saved[key] === "" ? { field: null, ignore: true } : { field: fields.find((f) => f.key === saved[key]) ?? null };
  }, "saved");
  pass((c) => ({ field: byName.get(headerKey(c.header)) ?? null }), "same-name");
  pass((c) => ({ field: bySynonym.get(headerKey(c.header)) ?? null }), "synonym");
  columns.forEach((column, i) => {
    if (out[i].field || out[i].ignore) return;
    const guess = contentGuess(column, fields, taken);
    if (guess) set(i, guess, "content", true);
  });
  return out;
}

/** What to save after the person confirms the mapping, for `suggestMapping({ saved })` next time. */
export function savedMapping(columns: SourceColumn[], mapping: ColumnMapping[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of mapping) {
    const column = columns.find((c) => c.index === m.column);
    if (column && (m.field || m.ignore)) out[headerKey(column.header)] = m.field ?? "";
  }
  return out;
}

/** Columns still undecided: no field and not "Don't import". */
export const undecided = (mapping: ColumnMapping[]) => mapping.filter((m) => !m.field && !m.ignore);

/** The groups of `required` that nothing is mapped to, as lists of fields that exist. */
export function missingRequired(mapping: ColumnMapping[], fields: TargetField[], required: string[][] = DEFAULT_REQUIRED): TargetField[][] {
  const mapped = new Set(mapping.filter((m) => m.field).map((m) => m.field));
  return required
    .map((group) => group.map((key) => fields.find((f) => f.key === key)).filter((f): f is TargetField => !!f))
    .filter((group) => group.length && !group.some((f) => mapped.has(f.key)));
}

/** "Email or Full name": a group of fields in words. */
export const fieldsInWords = (group: TargetField[]) => group.map((f) => f.label).join(" or ");
