import { importable, mergeValues } from "./match";
import type { AssignResult, Cluster, Decision, ExistingMatch, ImportPlan, ImportPolicy, NotImported, OwnerRow, PlanWrite, PossibleGroup, Rec, Side, TargetField, Validated } from "./types";
import { rowProblem } from "./validate";

/**
 * import-core / plan: what will happen to every row, in numbers. The plan is the one thing the review, the confirm
 * and the job all read, so the counts agree: contacts to create, contacts to update, rows skipped (with the reason)
 * and rows held for a pick or an admin.
 */

/** The decision for a cluster (combine unless said otherwise) or a possible group (kept apart unless said otherwise). */
export const decisionOf = (id: string, decisions: Record<string, Decision> | undefined, fallback: Decision): Decision => decisions?.[id] ?? fallback;

export interface PlanInput {
  validated: Validated;
  fields?: TargetField[];
  clusters?: Cluster[];
  possible?: PossibleGroup[];
  /** Per cluster or possible group id. */
  decisions?: Record<string, Decision>;
  existing?: ExistingMatch[];
  records?: Record<string, Rec>;
  policy?: ImportPolicy;
  /** line -> the contact a row updates when several match. */
  picks?: Record<number, string>;
  /** line -> field -> the side to keep, from the compare sheet. */
  overrides?: Record<number, Record<string, Side>>;
  /** From assignOwners over `ownerRows(planUnits(input))`. */
  owners?: AssignResult;
  tag?: string;
}

/** A contact the file makes: one row, or several combined. */
export interface PlanUnit {
  /** The first line. */
  line: number;
  lines: number[];
  values: Record<string, string>;
}

export interface PlannedUnit extends PlanUnit {
  action: "create" | "update" | "skip" | "hold";
  recordId?: string;
  reason?: string;
}

/** The contacts the file makes once the combine decisions are applied. */
export function unitsOf(input: Pick<PlanInput, "validated" | "clusters" | "possible" | "decisions">): PlanUnit[] {
  const { validated, clusters = [], possible = [], decisions } = input;
  const live = validated.rows.filter(importable);
  const taken = new Set<number>();
  let units: PlanUnit[] = [];
  for (const c of clusters) {
    if (decisionOf(c.id, decisions, "combine") !== "combine") continue;
    units.push({ line: c.lines[0], lines: c.lines, values: c.merged });
    for (const l of c.lines) taken.add(l);
  }
  for (const row of live) if (!taken.has(row.line)) units.push({ line: row.line, lines: [row.line], values: row.values });
  for (const g of possible) {
    if (decisionOf(g.id, decisions, "apart") !== "combine") continue;
    const joined = units.filter((u) => g.units.some((p) => p.line === u.line));
    if (joined.length < 2) continue;
    const lines = joined.flatMap((u) => u.lines).sort((a, b) => a - b);
    units = [...units.filter((u) => !joined.includes(u)), { line: lines[0], lines, values: mergeValues(joined) }];
  }
  return units.sort((a, b) => a.line - b.line);
}

/** What the file would write into a contact that exists: only what changes. Never clears a value. */
export function updateValues(file: Record<string, string>, existing: Record<string, string>, policy: ImportPolicy, overrides: Record<string, Side> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(file)) {
    if (!value) continue;
    const there = existing[key] ?? "";
    const side: Side = overrides[key] ?? (policy === "overwrite" || !there ? "file" : "existing");
    if (side === "file" && value !== there) out[key] = value;
  }
  return out;
}

/** How many fields differ between the file and a contact: both have a value and they are not the same. */
export function differingFields(file: Record<string, string>, existing: Record<string, string>): string[] {
  return Object.keys(file).filter((k) => file[k] && existing[k] && file[k] !== existing[k]);
}

export const RESTRICTED_REASON = "Matches a contact you cannot see. Held, so no copy is made; ask an admin.";

/** Decide for every contact the file makes: create, update, skip or hold. */
export function planUnits(input: PlanInput): PlannedUnit[] {
  const { existing = [], policy = "fill-empty", picks = {} } = input;
  const matches = new Map(existing.map((m) => [m.line, m]));
  return unitsOf(input).map((u): PlannedUnit => {
    const m = matches.get(u.line);
    if (!m) return { ...u, action: "create" };
    if (m.restricted) return { ...u, action: "hold", reason: RESTRICTED_REASON };
    if (policy === "create") return { ...u, action: "create" };
    if (policy === "skip") return { ...u, action: "skip", reason: "Already in your contacts" };
    const recordId = m.recordIds.length === 1 ? m.recordIds[0] : picks[u.line];
    if (!recordId || !m.recordIds.includes(recordId)) return { ...u, action: "hold", reason: `Matches ${m.recordIds.length} contacts: waiting for a pick` };
    return { ...u, action: "update", recordId };
  });
}

/** The rows that take part in the owner step: the contacts to create or update. Update rows keep their owner unless the plan reassigns. */
export function ownerRows(planned: PlannedUnit[]): OwnerRow[] {
  return planned.filter((p) => p.action === "create" || p.action === "update").map((p) => ({ line: p.line, values: p.values, existing: p.action === "update" }));
}

export function buildPlan(input: PlanInput): ImportPlan {
  const { validated, records = {}, policy = "fill-empty", overrides = {}, owners, tag } = input;
  const fields = input.fields ?? validated.fields;
  // The owner is a member id on the write, so the owner column's text is not written as a value.
  const ownerKeys = new Set(owners ? fields.filter((f) => f.type === "owner").map((f) => f.key) : []);
  const written = (values: Record<string, string>) => Object.fromEntries(Object.entries(values).filter(([k]) => !ownerKeys.has(k)));
  const skipped: NotImported[] = [];
  const held: NotImported[] = [];
  for (const row of validated.rows) {
    const reason = rowProblem(row, fields);
    if (reason) skipped.push({ line: row.line, reason });
  }
  const writes: PlanWrite[] = [];
  let combinedRows = 0;
  let combinedInto = 0;
  for (const p of planUnits(input)) {
    if (p.action === "skip") for (const line of p.lines) skipped.push({ line, reason: p.reason! });
    else if (p.action === "hold") for (const line of p.lines) held.push({ line, reason: p.reason! });
    else {
      if (p.lines.length > 1) {
        combinedRows += p.lines.length;
        combinedInto++;
      }
      const owner = owners && p.line in owners.owners ? owners.owners[p.line] : undefined;
      if (p.action === "create") writes.push({ op: "create", lines: p.lines, values: written(p.values), ...(owner !== undefined && { owner }) });
      else {
        const there = records[p.recordId!]?.values ?? {};
        writes.push({ op: "update", lines: p.lines, recordId: p.recordId, values: written(updateValues(p.values, there, policy, overrides[p.line])), ...(owner !== undefined && { owner }) });
      }
    }
  }
  skipped.sort((a, b) => a.line - b.line);
  held.sort((a, b) => a.line - b.line);
  return {
    writes,
    totals: {
      rows: validated.rows.length,
      create: writes.filter((w) => w.op === "create").length,
      update: writes.filter((w) => w.op === "update").length,
      skip: skipped.length,
      hold: held.length,
      combined: { rows: combinedRows, into: combinedInto },
    },
    skipped,
    held,
    policy,
    ...(tag && { tag }),
  };
}
