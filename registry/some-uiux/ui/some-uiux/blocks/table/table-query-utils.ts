/** @registry part-of="table-query-builder" */

/** What a field holds; decides which operators a rule offers. */
export type QueryFieldType = "text" | "number" | "select" | "date";

export interface QueryField<T = unknown> {
  id: string;
  label: string;
  type: QueryFieldType;
  /** Reads the cell value from a row. Dates may be a Date, an ISO string or epoch ms. */
  get: (row: T) => unknown;
  /** The choices of a select field. */
  options?: (string | { value: string; label: string })[];
}

export type QueryOp =
  | "contains"
  | "notContains"
  | "is"
  | "isNot"
  | "isEmpty"
  | "isNotEmpty"
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "isAnyOf"
  | "on"
  | "before"
  | "after";

/** A rule's value: a string, a list for is any of, a [from, to] pair for is between. Numbers as "12.5", days as "2026-11-12". */
export type QueryValue = string | string[] | [string, string];

export interface QueryRule {
  id: string;
  field: string;
  op: QueryOp;
  value: QueryValue;
}

export interface QueryGroup {
  join: "and" | "or";
  rules: QueryRule[];
}

export interface SortRule {
  id: string;
  desc: boolean;
}

export const EMPTY_GROUP: QueryGroup = { join: "and", rules: [] };

/** Operators per field type, in menu order, with their labels. */
export const OPERATORS: Record<QueryFieldType, { value: QueryOp; label: string }[]> = {
  text: [
    { value: "contains", label: "contains" },
    { value: "notContains", label: "does not contain" },
    { value: "is", label: "is" },
    { value: "isNot", label: "is not" },
    { value: "isEmpty", label: "is empty" },
    { value: "isNotEmpty", label: "is not empty" },
  ],
  number: [
    { value: "eq", label: "=" },
    { value: "neq", label: "≠" },
    { value: "gt", label: ">" },
    { value: "gte", label: "≥" },
    { value: "lt", label: "<" },
    { value: "lte", label: "≤" },
    { value: "between", label: "is between" },
    { value: "isEmpty", label: "is empty" },
  ],
  select: [
    { value: "is", label: "is" },
    { value: "isNot", label: "is not" },
    { value: "isAnyOf", label: "is any of" },
    { value: "isEmpty", label: "is empty" },
  ],
  date: [
    { value: "on", label: "is on" },
    { value: "before", label: "is before" },
    { value: "after", label: "is after" },
    { value: "between", label: "is between" },
    { value: "isEmpty", label: "is empty" },
  ],
};

/** The shape of value an operator takes. */
export type ValueKind = "none" | "single" | "list" | "pair";

export function valueKind(op: QueryOp): ValueKind {
  if (op === "isEmpty" || op === "isNotEmpty") return "none";
  if (op === "isAnyOf") return "list";
  if (op === "between") return "pair";
  return "single";
}

export function emptyValue(op: QueryOp): QueryValue {
  const k = valueKind(op);
  return k === "list" ? [] : k === "pair" ? ["", ""] : "";
}

export function optionList(field: Pick<QueryField, "options">): { value: string; label: string }[] {
  return (field.options ?? []).map((o) => (typeof o === "string" ? { value: o, label: o } : o));
}

/** A fresh rule on a field: its first operator and an empty value. */
export function newRule<T>(field: QueryField<T>, id: string): QueryRule {
  const op = OPERATORS[field.type][0].value;
  return { id, field: field.id, op, value: emptyValue(op) };
}

/** A new field resets the rule: first operator of that type, no value. */
export function changeField<T>(rule: QueryRule, field: QueryField<T>): QueryRule {
  return { ...newRule(field, rule.id) };
}

/** A new operator keeps what was typed when it can use it: single ↔ single, a single becomes the start of a pair or list and back. */
export function changeOp(rule: QueryRule, op: QueryOp): QueryRule {
  const from = valueKind(rule.op);
  const to = valueKind(op);
  if (from === to) return { ...rule, op };
  if (to === "none") return { ...rule, op, value: emptyValue(op) };
  const first = typeof rule.value === "string" ? rule.value : rule.value[0] ?? "";
  if (to === "single") return { ...rule, op, value: first };
  if (to === "pair") return { ...rule, op, value: [first, ""] };
  return { ...rule, op, value: first ? [first] : [] };
}

/** True once a rule has what its operator needs; a rule without is skipped. */
export function isLive(rule: QueryRule): boolean {
  const k = valueKind(rule.op);
  if (k === "none") return true;
  if (k === "single") return typeof rule.value === "string" && rule.value.trim() !== "";
  if (k === "list") return Array.isArray(rule.value) && rule.value.length > 0;
  return Array.isArray(rule.value) && rule.value.some((v) => v.trim() !== "");
}

export function liveCount(group: QueryGroup): number {
  return group.rules.filter(isLive).length;
}

/** "2 filters on", "No filter on, 1 not set yet". */
export function countLabel(group: QueryGroup): string {
  const live = liveCount(group);
  const pending = group.rules.length - live;
  const head = live === 0 ? "No filter on" : `${live} ${live === 1 ? "filter" : "filters"} on`;
  return pending > 0 ? `${head}, ${pending} not set yet` : head;
}

const isBlank = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);

/** A day key "YYYY-MM-DD" for a date-ish cell, read as written for strings (no time-zone shift). */
export function dayOf(v: unknown): string | null {
  if (isBlank(v)) return null;
  if (typeof v === "string") {
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(v);
    if (m) return m[1];
  }
  const d = v instanceof Date ? v : new Date(v as string | number);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

function testRule(cell: unknown, rule: QueryRule, type: QueryFieldType): boolean {
  const { op, value } = rule;
  if (op === "isEmpty") return isBlank(cell);
  if (op === "isNotEmpty") return !isBlank(cell);
  if (type === "number") {
    const n = num(cell);
    if (op === "between") {
      const [a, b] = value as [string, string];
      const lo = a.trim() === "" ? -Infinity : Number(a);
      const hi = b.trim() === "" ? Infinity : Number(b);
      return !Number.isNaN(n) && n >= Math.min(lo, hi) && n <= Math.max(lo, hi);
    }
    const x = Number(value);
    if (Number.isNaN(n)) return op === "neq";
    switch (op) {
      case "eq": return n === x;
      case "neq": return n !== x;
      case "gt": return n > x;
      case "gte": return n >= x;
      case "lt": return n < x;
      case "lte": return n <= x;
      default: return true;
    }
  }
  if (type === "date") {
    const d = dayOf(cell);
    if (op === "between") {
      const [a, b] = value as [string, string];
      const lo = a || "0000-00-00";
      const hi = b || "9999-99-99";
      return d !== null && d >= (lo < hi ? lo : hi) && d <= (lo < hi ? hi : lo);
    }
    const x = value as string;
    if (d === null) return false;
    return op === "on" ? d === x : op === "before" ? d < x : op === "after" ? d > x : true;
  }
  const s = isBlank(cell) ? "" : String(cell);
  if (op === "isAnyOf") return (value as string[]).includes(s);
  if (type === "select") return op === "is" ? s === value : op === "isNot" ? s !== value : true;
  const hay = s.toLowerCase();
  const needle = (value as string).trim().toLowerCase();
  switch (op) {
    case "contains": return hay.includes(needle);
    case "notContains": return !hay.includes(needle);
    case "is": return hay === needle;
    case "isNot": return hay !== needle;
    default: return true;
  }
}

/**
 * The query as one row test for DataTable's `rowFilter`. Rules with no value yet and rules on unknown fields
 * are skipped; with no live rules it returns undefined, so every row passes.
 */
export function compileQuery<T>(group: QueryGroup, fields: QueryField<T>[]): ((row: T) => boolean) | undefined {
  const byId = new Map(fields.map((f) => [f.id, f]));
  const tests = group.rules
    .filter((r) => isLive(r) && byId.has(r.field))
    .map((r) => {
      const f = byId.get(r.field)!;
      return (row: T) => testRule(f.get(row), r, f.type);
    });
  if (tests.length === 0) return undefined;
  return group.join === "or" ? (row) => tests.some((t) => t(row)) : (row) => tests.every((t) => t(row));
}

/** Sort rules: move one up (-1) or down (+1) in priority. */
export function moveSort<X = SortRule>(sort: X[], index: number, by: -1 | 1): X[] {
  const to = index + by;
  if (to < 0 || to >= sort.length) return sort;
  const next = sort.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** The first column not sorted yet, for a new sort rule. */
export function nextSortColumn(sort: SortRule[], columns: { id: string }[]): string | undefined {
  const used = new Set(sort.map((s) => s.id));
  return columns.find((c) => !used.has(c.id))?.id;
}
