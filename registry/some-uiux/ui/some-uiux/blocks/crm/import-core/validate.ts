import { columnsOf } from "./csv";
import { DEFAULT_REQUIRED, defaultDateOrder } from "./fields";
import type { ColumnMapping, DateOrder, Issue, IssueKind, PhoneFix, ProblemGroup, Table, TargetField, Validated, ValidRow, ValueFixes } from "./types";
import { fold, isEmail, isoDate, normalizePhone, parseDate } from "./values";

/**
 * import-core / validate: check every row once the columns are mapped. Problems are grouped by field and value, so
 * one fix (a corrected value, or a skip) covers every row with that value.
 */

/** The key of a problem value in `ValueFixes`: "email=pia.gill at bluefin". */
export const fixKey = (field: string, value: string) => `${field}=${value}`;

export const PROBLEM_TEXT: Record<IssueKind, string> = {
  "invalid-email": "Not an email address",
  "invalid-phone": "Not a phone number",
  "invalid-date": "Not a date",
  "no-identity": "",
  "not-in-list": "Not in the list",
};

export interface ValidateOptions {
  /** "VN" reads and shows phones as Vietnamese numbers. */
  country?: string;
  locale?: string;
  /** A replacement per value, or null to skip the rows with it. */
  fixes?: ValueFixes;
  /** Groups of fields; one of each group must have a value. Default [["email", "name", "firstName"]]. */
  required?: string[][];
}

interface Checked {
  value: string;
  kind?: IssueKind;
  fixes?: PhoneFix[];
}

function check(field: TargetField, raw: string, order: DateOrder, country: string | undefined): Checked {
  const v = raw.trim();
  if (!v) return { value: "" };
  switch (field.type) {
    case "email":
      return isEmail(v) ? { value: v.toLowerCase() } : { value: v, kind: "invalid-email" };
    case "phone": {
      const p = normalizePhone(v, country);
      return p.valid ? { value: p.display, fixes: p.fixes } : { value: v, kind: "invalid-phone" };
    }
    case "date": {
      const d = parseDate(v, order);
      return d ? { value: isoDate(d) } : { value: v, kind: "invalid-date" };
    }
    case "select": {
      const hit = field.options?.find((o) => fold(o) === fold(v));
      return hit ? { value: hit } : { value: "", kind: "not-in-list" };
    }
    default:
      return { value: v };
  }
}

/** Read every row through the mapping, normalise the values and collect the problems. */
export function validateRows(table: Table, mapping: ColumnMapping[], fields: TargetField[], opts: ValidateOptions = {}): Validated {
  const fixes = opts.fixes ?? {};
  const columns = columnsOf(table);
  const active = mapping.flatMap((m) => {
    const field = m.field && !m.ignore ? fields.find((f) => f.key === m.field) : undefined;
    return field ? [{ m, field, order: m.dateOrder ?? defaultDateOrder(columns[m.column], opts) }] : [];
  });
  const mapped: Record<string, number> = {};
  for (const a of active) mapped[a.field.key] = a.m.column;
  const required = (opts.required ?? DEFAULT_REQUIRED).map((g) => g.filter((k) => fields.some((f) => f.key === k))).filter((g) => g.length);
  const phoneFixes: Record<PhoneFix, number> = { "no-plus": 0, zero: 0, prefix: 0 };
  const grouped = new Map<string, ProblemGroup>();

  const note = (key: string, field: string, kind: IssueKind, value: string, line: number, recheck: (fix: string) => boolean, options?: string[]) => {
    const found = grouped.get(key);
    if (found) {
      found.lines.push(line);
      return;
    }
    const fix = fixes[key];
    const status = fix === undefined ? "open" : fix === null ? "skipped" : recheck(fix) ? "fixed" : "open";
    grouped.set(key, { key, field, kind, value, lines: [line], blocking: kind !== "not-in-list", status, fix, options });
  };

  const rows: ValidRow[] = table.rows.map((cells, r) => {
    const line = table.lines[r];
    const values: Record<string, string> = {};
    const issues: Issue[] = [];
    let skipped: string | undefined;
    for (const { m, field, order } of active) {
      const raw = (cells[m.column] ?? "").trim();
      const original = check(field, raw, order, opts.country);
      for (const f of original.fixes ?? []) phoneFixes[f]++;
      const key = fixKey(field.key, raw);
      const fix = original.kind ? fixes[key] : undefined;
      if (original.kind) note(key, field.key, original.kind, raw, line, (v) => !check(field, v, order, opts.country).kind, field.options);
      let result = original;
      if (fix === null) skipped = "Skipped by you";
      else if (typeof fix === "string") result = check(field, fix, order, opts.country);
      if (result.kind && fix !== null) issues.push({ field: field.key, value: result.value || raw, kind: result.kind, blocking: result.kind !== "not-in-list", key });
      // An empty cell never overwrites a value another column of the same field gave.
      if (!values[field.key] || result.value) values[field.key] = result.kind === "not-in-list" ? "" : result.value;
    }
    for (const group of required) {
      if (group.some((k) => values[k])) continue;
      const key = fixKey("identity", "");
      note(key, group[0], "no-identity", "", line, () => false);
      if (fixes[key] === null) skipped = "Skipped by you";
      else issues.push({ field: group[0], value: "", kind: "no-identity", blocking: true, key });
    }
    return { line, values, issues, ...(skipped && { skipped }) };
  });

  const groups = [...grouped.values()].sort((a, b) => Number(b.blocking) - Number(a.blocking) || a.lines[0] - b.lines[0]);
  const problemRows = new Set(groups.flatMap((g) => g.lines)).size;
  return { rows, groups, problemRows, phoneFixes, mapped, fields: active.map((a) => a.field) };
}

/** "email or name": what a row with no identity lacks. */
export function identityWords(fields: TargetField[], required: string[][] = DEFAULT_REQUIRED): string {
  const group = (required[0] ?? []).map((k) => fields.find((f) => f.key === k)).filter((f): f is TargetField => !!f);
  return group.map((f) => f.short ?? f.label.toLowerCase()).join(" or ");
}

/** Why a row will not be imported: its skip, or its first blocking problem in words. Null when it can be imported. */
export function rowProblem(row: ValidRow, fields: TargetField[]): string | null {
  if (row.skipped) return row.skipped;
  const issue = row.issues.find((i) => i.blocking);
  if (!issue) return null;
  return issue.kind === "no-identity" ? `No ${identityWords(fields)}` : `${PROBLEM_TEXT[issue.kind]}: ${issue.value}`;
}
