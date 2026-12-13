import { CONTACT_FIELDS, decisionOf, differingFields } from "../import-core";
import type { Cluster, Decision, ExistingMatch, ImportPolicy, PossibleUnit, ProblemGroup, Rec, Side, TargetField, Validated } from "../import-core";

/**
 * import-review / utils: the sentences and small lookups of the review step, as pure functions.
 */

export const POLICY_OPTIONS: { value: ImportPolicy; label: string }[] = [
  { value: "fill-empty", label: "Fill empty fields" },
  { value: "overwrite", label: "Overwrite" },
  { value: "skip", label: "Skip" },
  { value: "create", label: "Create anyway" },
];

export const POLICY_TEXT: Record<ImportPolicy, string> = {
  "fill-empty": "Adds what is missing. Never replaces a value, never clears one.",
  overwrite: "Replaces a value with the file's. Never clears one.",
  skip: "Rows that match a contact are not imported.",
  create: "Creates a new contact even when one is already there.",
};

/** "same email", "same phone", "same customer code". */
export const BY_TEXT: Record<string, string> = { email: "same email", phone: "same phone", code: "same customer code" };

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** "1 row, row 117" and "17 rows, row 6, 16, 26, 37...": how many rows and which. */
export function rowsLabel(lines: number[]): string {
  const shown = lines.slice(0, 4).join(", ");
  return `${plural(lines.length, "row")}, row ${shown}${lines.length > 4 ? "..." : ""}`;
}

/** What happens to the rows of a problem group, in words. */
export function problemConsequence(group: ProblemGroup): string {
  if (group.status === "skipped") return "skipped";
  return group.blocking ? "not imported until fixed" : "imported without this value";
}

/** "Apply to 17 rows" / "Skip these rows". */
export const applyLabel = (n: number) => `Apply to ${plural(n, "row")}`;
export const skipLabel = (n: number) => (n === 1 ? "Skip this row" : "Skip these rows");

/** Counts for a section badge: how many groups are still open and blocking. */
export function openBlocking(groups: ProblemGroup[]): number {
  return groups.filter((g) => g.blocking && g.status === "open").length;
}

/** The values of the contact a line stands for: the combined contact when its cluster is combined, else the row. */
export function valuesOfLine(line: number, validated: Validated, clusters: Cluster[], decisions: Record<string, Decision> | undefined): Record<string, string> {
  const cluster = clusters.find((c) => c.lines[0] === line && decisionOf(c.id, decisions, "combine") === "combine");
  return cluster?.merged ?? validated.rows.find((r) => r.line === line)?.values ?? {};
}

/** The columns a duplicate table shows: name, email and phone when mapped, and the first other field whose values differ among the rows. */
export function clusterColumns(lineValues: Record<string, string>[], fields: TargetField[]): TargetField[] {
  const rank = (f: TargetField) => CONTACT_FIELDS.findIndex((c) => c.key === f.key) + 1 || CONTACT_FIELDS.length + 1;
  const sorted = [...fields].sort((a, b) => rank(a) - rank(b));
  const key = ["name", "email", "phone"].map((k) => sorted.find((f) => f.key === k)).filter((f): f is TargetField => !!f);
  const differs = (f: TargetField) => new Set(lineValues.map((v) => v[f.key] ?? "")).size > 1 && lineValues.some((v) => v[f.key]);
  const other = sorted.find((f) => !key.includes(f) && differs(f));
  return [...key, ...(other ? [other] : [])].slice(0, 4);
}

/** "Row 2 · +1 415 555 2000 · ada.abara@quillladder.example": a unit of a possible duplicate, in one line. */
export function unitLine(unit: PossibleUnit): string {
  const bits = [unit.values.phone, unit.values.email, unit.values.company].filter(Boolean).slice(0, 3);
  return [`Row ${unit.line}`, ...bits].join(" · ");
}

/** How many contacts still wait for a pick or an admin. */
export function needPick(existing: ExistingMatch[], picks: Record<number, string>, policy: ImportPolicy): number {
  return existing.filter((m) => m.restricted || (m.recordIds.length > 1 && !picks[m.line] && (policy === "fill-empty" || policy === "overwrite"))).length;
}

/** The record a match resolves to: the only one, or the pick. */
export function resolvedRecord(match: ExistingMatch, picks: Record<number, string>): string | undefined {
  return match.recordIds.length === 1 ? match.recordIds[0] : picks[match.line];
}

/** "same email, 1 field differs". */
export function matchDetail(match: ExistingMatch, unit: Record<string, string>, record: Rec | undefined, picks: Record<number, string>): string {
  if (match.restricted && !match.recordIds.length) return "Matches a contact you cannot see. Held, so no copy is made; ask an admin.";
  const by = BY_TEXT[match.by] ?? "same contact";
  if (match.recordIds.length > 1 && !picks[match.line]) return `${match.recordIds.length} contacts match, ${by}. Pick one.`;
  if (!record) return by;
  const n = differingFields(unit, record.values).length;
  return `${by}, ${n === 0 ? "nothing differs" : `${plural(n, "field")} ${n === 1 ? "differs" : "differ"}`}`;
}

/** The sides the compare sheet starts from: the contact keeps its values unless the policy overwrites. */
export const defaultSide = (policy: ImportPolicy): Side => (policy === "overwrite" ? "file" : "existing");

/** "Jonas Berg · Hollowpine Textiles": a contact in a pick list. */
export function recordLabel(rec: Rec): string {
  const name = rec.values.name || rec.values.email || rec.id;
  const more = ["company", "email", "title"].map((k) => rec.values[k]).find((v) => v && v !== name);
  return more ? `${name} · ${more}` : name;
}
