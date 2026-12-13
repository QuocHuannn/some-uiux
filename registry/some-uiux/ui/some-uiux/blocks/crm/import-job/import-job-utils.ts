import type { ImportPlan, ImportResult, JobPhase, NotImported, UndoPreview } from "../import-core";

/**
 * import-job / utils: the numbers and sentences of the end of an import, as pure functions.
 */

export type JobState = "confirm" | "running" | "result" | "undone";

export const PHASE_TEXT: Record<JobPhase, string> = {
  queued: "Starting",
  checking: "Checking the contacts",
  writing: "Writing contacts",
  finishing: "Finishing up",
  done: "Done",
  cancelled: "Stopped",
  failed: "Failed",
};

const n = (value: number) => value.toLocaleString("en-US");

/** "1 contact", "147 contacts". */
export const nounOf = (count: number, noun: [string, string]) => `${n(count)} ${count === 1 ? noun[0] : noun[1]}`;
/** "1 row", "3 rows". */
export const rowsOf = (count: number) => `${n(count)} ${count === 1 ? "row" : "rows"}`;

export interface ConfirmRow {
  key: "create" | "update" | "skip" | "hold";
  label: string;
  value: string;
  note: string;
}

/** The rows of the confirm: the same numbers as the review, nothing hidden. Rows with nothing to say are left out, except Create. */
export function confirmRows(plan: ImportPlan, noun: [string, string]): ConfirmRow[] {
  const t = plan.totals;
  const rows: ConfirmRow[] = [
    { key: "create", label: "Create", value: nounOf(t.create, noun), note: t.combined.into ? `${rowsOf(t.combined.rows)} combined into ${n(t.combined.into)}` : "" },
  ];
  if (t.update)
    rows.push({
      key: "update",
      label: "Update",
      value: nounOf(t.update, noun),
      note: plan.policy === "overwrite" ? "Existing contacts: values replaced, none cleared" : "Existing contacts: fill empty fields only",
    });
  if (t.skip) rows.push({ key: "skip", label: "Skip", value: rowsOf(t.skip), note: "In the error file, with the reason" });
  if (t.hold) rows.push({ key: "hold", label: "Hold", value: rowsOf(t.hold), note: "Waiting for a pick, not imported" });
  return rows;
}

/** "146 new · 2 update existing · 3 rows combined into 1 · 3 skipped · 2 need a pick". */
export function confirmSummary(plan: ImportPlan): string {
  const t = plan.totals;
  return [
    t.create - t.combined.into > 0 && `${n(t.create - t.combined.into)} new`,
    t.update > 0 && `${n(t.update)} update existing`,
    t.combined.into > 0 && `${rowsOf(t.combined.rows)} combined into ${n(t.combined.into)}`,
    t.skip > 0 && `${n(t.skip)} skipped`,
    t.hold > 0 && `${n(t.hold)} need a pick`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The contacts an import writes. */
export const writing = (plan: ImportPlan) => plan.totals.create + plan.totals.update;

/** Every row that did not make it, the backend's refusals first. */
export const notImported = (result: ImportResult): NotImported[] => [...result.failed, ...result.skipped, ...result.held];

/** The headline of a result: what was imported, and how much was left out. */
export function resultHeadline(result: ImportResult, noun: [string, string], total: number): string {
  const done = result.created + result.updated;
  if (result.cancelled) return `Stopped after ${nounOf(done, noun)} of ${n(total)}`;
  return done === 0 ? "Nothing was imported" : `Imported ${nounOf(done, noun)}`;
}

/** "3 rows were not imported". */
export const leftOutLine = (count: number) => `${rowsOf(count)} ${count === 1 ? "was" : "were"} not imported`;

/** What an undo will do, as sentences: remove, put back, keep. */
export function undoEffects(preview: UndoPreview, removeEdited: boolean, noun: [string, string]): string[] {
  const edited = preview.edited.created + preview.edited.updated;
  const out: string[] = [];
  const remove = preview.remove + (removeEdited ? preview.edited.created : 0);
  const restore = preview.restore + (removeEdited ? preview.edited.updated : 0);
  if (remove) out.push(`Remove ${nounOf(remove, noun)} this import created`);
  if (restore) out.push(`Put back ${nounOf(restore, noun)} to how they were before`);
  if (edited && !removeEdited) out.push(`Keep ${nounOf(edited, noun)} someone edited after the import`);
  if (!out.length) out.push("Nothing to undo");
  return out;
}

/** The name of the error file: "trade-show-leads-nov-not-imported.csv". */
export const errorFileName = (source: string) => `${source.replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "import"}-not-imported.csv`;
