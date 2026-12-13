/** @registry part-of="elicitation-form" */
// Original some-uiux code: the field rules follow the MCP elicitation `requestedSchema` (a flat object of primitives).

/** One field of the schema a server sends with an elicitation request: a string, number, integer, boolean or enum. */
export interface ElicitationText {
  type: "string";
  title?: string;
  description?: string;
  minLength?: number;
  maxLength?: number;
  format?: "email" | "uri" | "date" | "date-time";
  default?: string;
  enum?: never;
}
export interface ElicitationEnum {
  type: "string";
  title?: string;
  description?: string;
  enum: string[];
  /** Labels for the options, in the same order. */
  enumNames?: string[];
  default?: string;
}
export interface ElicitationNumber {
  type: "number" | "integer";
  title?: string;
  description?: string;
  minimum?: number;
  maximum?: number;
  default?: number;
}
export interface ElicitationBoolean {
  type: "boolean";
  title?: string;
  description?: string;
  default?: boolean;
}
export type ElicitationProperty = ElicitationText | ElicitationEnum | ElicitationNumber | ElicitationBoolean;

/** The `requestedSchema` of an elicitation request: a flat object, fields in the order given. */
export interface ElicitationSchema {
  type?: "object";
  properties: Record<string, ElicitationProperty>;
  required?: string[];
}

/** What the person typed, as sent back to the server: strings, numbers and booleans. Empty optional fields are left out. */
export type ElicitationValues = Record<string, string | number | boolean>;

/** Form state: every field as the control holds it (numbers as typed text, so "1." is not lost). */
export type ElicitationDraft = Record<string, string | boolean>;

export type ElicitationStatus = "pending" | "accepted" | "declined" | "cancelled";

export const isEnum = (p: ElicitationProperty): p is ElicitationEnum => p.type === "string" && Array.isArray(p.enum);

/** The label of a field: its title, else its key in words ("repo_name" → "Repo name"). */
export function fieldLabel(key: string, p: ElicitationProperty): string {
  if (p.title) return p.title;
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The label of one enum option: its enumNames entry, else the value. */
export const optionLabel = (p: ElicitationEnum, i: number) => p.enumNames?.[i] ?? p.enum[i] ?? "";

/** The starting draft: each field's default, else empty (booleans false). */
export function initialDraft(schema: ElicitationSchema, values?: Partial<ElicitationValues>): ElicitationDraft {
  const out: ElicitationDraft = {};
  for (const [key, p] of Object.entries(schema.properties)) {
    const v = values?.[key] ?? p.default;
    out[key] = p.type === "boolean" ? v === true : v === undefined ? "" : String(v);
  }
  return out;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URI = /^[a-z][a-z0-9+.-]*:\/\/[^\s]+$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/i;
/** A real calendar day: 2026-02-30 and 2026-13-01 are refused. */
const realDay = (day: string) => DATE.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;

/**
 * A date-time as RFC 3339 with seconds and an offset, as JSON Schema's date-time format requires. The picker gives local
 * time without either ("2026-12-12T14:00"), which is read as the person's local time and sent in UTC.
 */
export function toRfc3339(text: string): string {
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? text : d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** Why a field's value is not acceptable, in words, or undefined when it is fine. */
export function fieldProblem(p: ElicitationProperty, raw: string | boolean, required: boolean): string | undefined {
  if (p.type === "boolean") return undefined;
  const text = String(raw).trim();
  if (!text) return required ? "Required." : undefined;
  if (isEnum(p)) return p.enum.includes(text) ? undefined : "Pick one of the options.";
  if (p.type === "number" || p.type === "integer") {
    const n = Number(text);
    if (!Number.isFinite(n)) return "Enter a number.";
    if (p.type === "integer" && !Number.isInteger(n)) return "Enter a whole number.";
    if (p.minimum !== undefined && n < p.minimum) return `At least ${p.minimum}.`;
    if (p.maximum !== undefined && n > p.maximum) return `At most ${p.maximum}.`;
    return undefined;
  }
  if (p.type !== "string") return undefined;
  if (p.minLength !== undefined && text.length < p.minLength) return `At least ${p.minLength} characters.`;
  if (p.maxLength !== undefined && text.length > p.maxLength) return `At most ${p.maxLength} characters.`;
  if (p.format === "email" && !EMAIL.test(text)) return "Enter an email address.";
  if (p.format === "uri" && !URI.test(text)) return "Enter a full link, starting with https://.";
  if (p.format === "date" && !realDay(text)) return "Enter a real date.";
  if (p.format === "date-time" && (!DATE_TIME.test(text) || !realDay(DATE_TIME.exec(text)?.[1] ?? "") || Number.isNaN(Date.parse(text)))) return "Enter a real date and time.";
  return undefined;
}

/** Every field's problem, keyed by field. Empty when the draft can be sent. */
export function draftProblems(schema: ElicitationSchema, draft: ElicitationDraft): Record<string, string> {
  const req = new Set(schema.required ?? []);
  const out: Record<string, string> = {};
  for (const [key, p] of Object.entries(schema.properties)) {
    const problem = fieldProblem(p, draft[key] ?? "", req.has(key));
    if (problem) out[key] = problem;
  }
  return out;
}

/** The content sent with Accept: typed values, empty optional fields left out. */
export function toValues(schema: ElicitationSchema, draft: ElicitationDraft): ElicitationValues {
  const out: ElicitationValues = {};
  for (const [key, p] of Object.entries(schema.properties)) {
    const v = draft[key];
    if (p.type === "boolean") out[key] = v === true;
    else if (typeof v === "string" && v.trim()) out[key] = p.type === "number" || p.type === "integer" ? Number(v) : p.type === "string" && !isEnum(p) && p.format === "date-time" ? toRfc3339(v.trim()) : v.trim();
  }
  return out;
}

/** A value as the receipt shows it: Yes/No, the enum's name, or the text. */
export function valueText(p: ElicitationProperty, v: string | number | boolean | undefined): string {
  if (v === undefined || v === "") return "Not given";
  if (p.type === "boolean") return v ? "Yes" : "No";
  if (isEnum(p)) {
    const i = p.enum.indexOf(String(v));
    return i >= 0 ? optionLabel(p, i) : String(v);
  }
  return String(v);
}
