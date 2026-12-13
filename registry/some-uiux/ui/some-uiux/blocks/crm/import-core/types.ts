/**
 * import-core: the shared types of a spreadsheet import. Pure TypeScript, no React, deterministic.
 *
 * The pipeline, one function per step:
 *   readFile -> Table -> columnsOf -> suggestMapping -> validateRows -> clusterRows -> (adapter.findMatches)
 *   -> assignOwners -> buildPlan -> adapter.start / progress / result -> previewUndo / undo.
 */

/* ── Reading a file ── */

export type Separator = "," | ";" | "\t" | "|";
export type EncodingId = "utf-8" | "utf-16le" | "utf-16be" | "windows-1258" | "windows-1252" | "tcvn3" | "vni";
export type LegacyFont = "tcvn3" | "vni";

export interface ImportLimits {
  /** Largest file, in bytes. */
  bytes: number;
  /** Most data rows. */
  rows: number;
}

/** 50 MB and 200,000 rows. */
export const DEFAULT_LIMITS: ImportLimits = { bytes: 50 * 1024 * 1024, rows: 200_000 };

/** A spreadsheet read into text cells. */
export interface Table {
  /** One name per column: the header row, or "Column 1"... when the file has none. */
  columns: string[];
  /** Data rows, each as wide as `columns`. */
  rows: string[][];
  /** The record number of each row in the file (the header is record 1), so "row 117" means the same in the file and here. */
  lines: number[];
  /** Whether the first record is a header. */
  hasHeader: boolean;
}

/** What the person (or a rule) chose for a read. Anything left out is guessed. */
export interface ReadOptions {
  encoding?: EncodingId;
  separator?: Separator;
  header?: boolean;
}

export interface ReadConfig {
  /** "vi" tries Windows-1258 before 1252 and looks for TCVN3 and VNI text. */
  locale?: string;
  limits?: ImportLimits;
}

/** One name as the file has it and as it reads once converted. */
export interface LegacySample {
  before: string;
  after: string;
}

export type ReadResult =
  | {
      status: "ok";
      table: Table;
      size: number;
      encoding: EncodingId;
      separator: Separator;
      header: boolean;
      /** The old font the text was converted from, when it was. */
      converted?: LegacyFont;
    }
  | { status: "too-large"; size: number; rows?: number; limits: ImportLimits }
  | { status: "unreadable"; size: number; reason: string }
  | { status: "legacy-font"; size: number; font: LegacyFont; samples: LegacySample[] };

/* ── Fields and the mapping ── */

export type FieldType = "text" | "email" | "phone" | "date" | "select" | "owner" | "number";

/** A field of your CRM. */
export interface TargetField {
  key: string;
  label: string;
  type?: FieldType;
  /** Other names a column may have, in any language. Matched ignoring case and accents. */
  synonyms?: string[];
  /** The values a `select` field accepts. */
  options?: string[];
  /** How the field is named in a sentence, e.g. "name" for "Full name": "No email or name". */
  short?: string;
  /** A field created while mapping. */
  custom?: boolean;
}

export type DateOrder = "dmy" | "mdy";

/** A column of the file, summarised for mapping. From `columnsOf(table)`. */
export interface SourceColumn {
  index: number;
  header: string;
  /** The first distinct non-empty values. */
  samples: string[];
  /** Non-empty values. */
  filled: number;
  /** Values that look like an email address, a phone number, a date. */
  looks: { email: number; phone: number; date: number };
  /**
   * What the dates of the column say about their order: "dmy" or "mdy" when some date can only be read one way,
   * "mixed" when they disagree, "ambiguous" when every date reads both ways, null when there are no such dates.
   */
  dateOrder: DateOrder | "mixed" | "ambiguous" | null;
}

export type MappingReason = "same-name" | "synonym" | "saved" | "content" | "chosen" | "none";

/** What happens to one column. */
export interface ColumnMapping {
  /** Index in `Table.columns`. */
  column: number;
  /** The field it goes to, or null while nothing is chosen. */
  field: string | null;
  /** "Don't import": decided, but not used. */
  ignore?: boolean;
  reason: MappingReason;
  /** A guess worth a second look. */
  needsCheck?: boolean;
  /** How a column of dates reads. */
  dateOrder?: DateOrder;
}

/* ── Checking the values ── */

export type PhoneFix = "no-plus" | "zero" | "prefix";

export type IssueKind = "invalid-email" | "invalid-phone" | "invalid-date" | "no-identity" | "not-in-list";

export interface Issue {
  field: string;
  value: string;
  kind: IssueKind;
  /** The row is not imported until it is fixed or skipped. A non-blocking issue imports the row without the value. */
  blocking: boolean;
  key: string;
}

/** A row of the file after the mapping and the checks. */
export interface ValidRow {
  /** The record number in the file. */
  line: number;
  /** One normalised value per mapped field; "" when empty. */
  values: Record<string, string>;
  /** What is still wrong. */
  issues: Issue[];
  /** Why the row is skipped (a fix of null), if it is. */
  skipped?: string;
}

/** A fix per value: a replacement for every row with that field and value; null skips those rows. */
export type ValueFixes = Record<string, string | null>;

/** The rows with the same problem in the same value, so one fix covers all of them. */
export interface ProblemGroup {
  key: string;
  field: string;
  kind: IssueKind;
  value: string;
  lines: number[];
  blocking: boolean;
  /** "open" until a fix is set; "fixed" with a replacement that is valid; "skipped" with null. */
  status: "open" | "fixed" | "skipped";
  fix?: string | null;
  /** The accepted values, for a `select` field. */
  options?: string[];
}

export interface Validated {
  rows: ValidRow[];
  groups: ProblemGroup[];
  /** Rows with at least one problem, fixed or not. */
  problemRows: number;
  /** How many values each phone fix touched. */
  phoneFixes: Record<PhoneFix, number>;
  /** The mapped fields (key -> column index). */
  mapped: Record<string, number>;
  /** Fields in column order, for tables. */
  fields: TargetField[];
}

/* ── Duplicates ── */

export interface MatchRule {
  id: string;
  /** "same email": what a group says about itself. */
  label: string;
  /** A weaker rule: the rows are only listed, never combined unless the person says so. */
  possible?: boolean;
  /** The value two rows share to match. Empty means the row does not take part. */
  key: (values: Record<string, string>) => string;
}

/** Rows of the file that are the same person, combined into one contact. */
export interface Cluster {
  id: string;
  lines: number[];
  /** "same email". */
  reason: string;
  /** The values the combined contact gets. */
  merged: Record<string, string>;
}

export interface PossibleUnit {
  /** First line of the unit. */
  line: number;
  lines: number[];
  values: Record<string, string>;
}

/** Rows that might be one person and are kept apart unless the person says so. */
export interface PossibleGroup {
  id: string;
  reason: string;
  units: PossibleUnit[];
}

export type Decision = "combine" | "apart";

/* ── Contacts that are already there ── */

export interface Rec {
  id: string;
  values: Record<string, string>;
  /** A member id. */
  owner?: string;
  /** A logical clock tick of the last edit. */
  updatedAt?: number;
  /** The person importing cannot see this contact. */
  restricted?: boolean;
}

export interface MatchKey {
  /** The unit's first line. */
  line: number;
  email?: string;
  phone?: string;
  code?: string;
}

export interface ExistingMatch {
  line: number;
  /** The contacts that match; empty when the only match is one the person cannot see. */
  recordIds: string[];
  /** "email", "phone" or "code". */
  by: string;
  /** Matches a contact the person cannot see: held, never copied. */
  restricted?: boolean;
}

export type ImportPolicy = "fill-empty" | "overwrite" | "skip" | "create";
export type Side = "file" | "existing";

/* ── Owners ── */

export interface Member {
  id: string;
  name: string;
  email?: string;
  active: boolean;
}

export type OwnerRule =
  | { type: "file" }
  | { type: "one"; member: string }
  | { type: "round-robin"; members: string[] }
  | { type: "field"; field: string; map: Record<string, string> };

export type OwnerFallback = { type: "round-robin" } | { type: "member"; member: string } | { type: "none" };

export interface OwnerPlan {
  /** Tried in order: the first rule that settles a row wins. */
  rules: OwnerRule[];
  /** Rows no rule settles. */
  fallback: OwnerFallback;
  /** Owner values the person mapped by hand: ownerKey(value) -> member id. */
  aliases: Record<string, string>;
  /** Update the owner of contacts that already exist. */
  reassignExisting: boolean;
}

export interface OwnerRow {
  line: number;
  values: Record<string, string>;
  /** The row updates a contact that is already there. */
  existing?: boolean;
}

export interface Unresolved {
  /** The value as first seen in the file. */
  value: string;
  reason: "unmatched" | "ambiguous" | "inactive";
  lines: number[];
  /** The members it could be (ambiguous), or the one who left (inactive). */
  candidates: string[];
  /** The member the person mapped it to, if they did. */
  alias?: string;
}

export interface OwnerSplit {
  member: string;
  count: number;
  /** Of which rows given by the fallback. */
  fallback: number;
}

export interface AssignResult {
  /** line -> member id; null when nobody. Rows that keep their existing owner are left out. */
  owners: Record<number, string | null>;
  split: OwnerSplit[];
  unresolved: Unresolved[];
  /** Rows that were assigned. */
  total: number;
}

/* ── The plan and the job ── */

export interface NotImported {
  line: number;
  reason: string;
}

export interface PlanWrite {
  op: "create" | "update";
  /** The rows of the file this contact comes from. */
  lines: number[];
  /** What is written: the whole contact for a create, the changed fields for an update. */
  values: Record<string, string>;
  /** The contact to update. */
  recordId?: string;
  /** A member id; undefined leaves the owner as it is. */
  owner?: string | null;
}

export interface PlanTotals {
  rows: number;
  create: number;
  update: number;
  skip: number;
  hold: number;
  /** Rows combined into fewer contacts: `rows` of them became `into`. */
  combined: { rows: number; into: number };
}

export interface ImportPlan {
  writes: PlanWrite[];
  totals: PlanTotals;
  /** Rows that will not be imported, with the reason. */
  skipped: NotImported[];
  /** Rows waiting for a pick or an admin. */
  held: NotImported[];
  policy: ImportPolicy;
  /** A tag every imported contact gets, to find the batch later. */
  tag?: string;
}

export type JobPhase = "queued" | "checking" | "writing" | "finishing" | "done" | "cancelled" | "failed";

export interface JobProgress {
  phase: JobPhase;
  done: number;
  total: number;
  error?: string;
}

export interface ImportResult {
  created: number;
  updated: number;
  /** Rows the backend refused. */
  failed: NotImported[];
  createdIds: string[];
  updatedIds: string[];
  /** Skipped and held rows of the plan, for the error file. */
  skipped: NotImported[];
  held: NotImported[];
  /** Stopped before the end: what was written stays written. */
  cancelled?: boolean;
}

export interface UndoPreview {
  /** Contacts the import created that nobody touched since. */
  remove: number;
  /** Contacts the import updated that nobody touched since. */
  restore: number;
  /** Contacts edited after the import: kept unless the person asks to remove them. */
  edited: { created: number; updated: number };
}

export interface UndoReport {
  removed: number;
  restored: number;
  kept: number;
}
