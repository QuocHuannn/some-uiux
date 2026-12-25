/** @registry part-of="decision-matrix" */
/**
 * Pure helpers for the Decision Matrix: which cells win their row, which rows say nothing, and how the chosen
 * columns change. No React, so tests and servers can use them.
 */

/** What a criterion reads off a candidate. Numbers can win a row; text and yes/no only describe. */
export type MatrixValue = number | string | boolean | null | undefined;

// Adapted from meta/astryx (MIT, © 2026 Meta Platforms, Inc.) packages/cli/assets/templates/pages/table-comparison/page.tsx @ a934e92.

/**
 * The columns holding the best value of a row, among the columns on screen only. Ties all win. Nothing wins when the
 * row has no direction, fewer than two numbers, or every number is the same (a mark everywhere says nothing).
 */
export function bestColumns(values: readonly MatrixValue[], better?: "higher" | "lower"): Set<number> {
  const won = new Set<number>();
  if (!better) return won;
  const nums = values.map((v) => (typeof v === "number" && Number.isFinite(v) ? v : null));
  const present = nums.filter((v): v is number => v !== null);
  if (present.length < 2) return won;
  const top = better === "higher" ? Math.max(...present) : Math.min(...present);
  if (present.every((v) => v === top)) return won;
  nums.forEach((v, i) => v === top && won.add(i));
  return won;
}

/** True when every column shows the same value, so "Only differences" can hide the row. */
export function rowIsUniform(values: readonly MatrixValue[]): boolean {
  return values.every((v) => Object.is(v ?? null, values[0] ?? null));
}

/** The chosen column ids with column `at` showing `id` instead. An id already on screen elsewhere is refused. */
export function setColumn(columns: readonly string[], at: number, id: string): string[] {
  if (at < 0 || at >= columns.length || columns.some((c, i) => c === id && i !== at)) return [...columns];
  return columns.map((c, i) => (i === at ? id : c));
}

/** Adds the first candidate not on screen yet; unchanged when every candidate is shown or `max` is reached. */
export function addColumn(columns: readonly string[], all: readonly string[], max: number): string[] {
  if (columns.length >= max) return [...columns];
  const next = all.find((id) => !columns.includes(id));
  return next === undefined ? [...columns] : [...columns, next];
}

/** Drops column `at`, never below `min` columns. */
export function removeColumn(columns: readonly string[], at: number, min: number): string[] {
  if (columns.length <= min || at < 0 || at >= columns.length) return [...columns];
  return columns.filter((_, i) => i !== at);
}

/** Keeps only ids that exist, without repeats, so a stale or hand-written list never breaks the table. */
export function cleanColumns(columns: readonly string[], all: readonly string[]): string[] {
  const seen = new Set<string>();
  return columns.filter((id) => all.includes(id) && !seen.has(id) && Boolean(seen.add(id)));
}

/** Criteria in their groups, in the order each group first appears. Ungrouped criteria form a group with no name. */
export function groupCriteria<C extends { group?: string }>(criteria: readonly C[]): { name: string | undefined; items: C[] }[] {
  const groups: { name: string | undefined; items: C[] }[] = [];
  for (const c of criteria) {
    const g = groups.find((x) => x.name === c.group);
    if (g) g.items.push(c);
    else groups.push({ name: c.group, items: [c] });
  }
  return groups;
}
