/** @registry part-of="waffle-chart" */
/** Pure helpers for WaffleChart: whole cells per category, and handing cells over with as few moves as possible. No React. */

export interface WaffleCell {
  /** Persistent identity: the same element travels when the data changes. */
  id: number;
  /** The category that owns the cell, or null for a spare one. */
  key: string | null;
  /** Its place in fill order: column by column from the bottom-left corner. */
  slot: number;
}

// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/waffle-chart/waffle-chart.tsx via https://uiarc.dev/r/waffle-chart.json (fetched 2026-12-15).

/** Whole cells per value by largest remainder, so the counts always add up to `cells`. Negatives count as zero. */
export function allocate(values: number[], cells: number): number[] {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / total) * cells);
  const counts = exact.map(Math.floor);
  let left = cells - counts.reduce((s, c) => s + c, 0);
  const order = exact.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0; left > 0 && k < order.length; k++, left--) counts[order[k]!.i]!++;
  return counts;
}

/**
 * Hands cells to categories while moving as few as possible: each category keeps the cells it already had, surplus
 * cells join the categories that grew, and every block takes its cells in their previous order so paths never cross.
 */
export function reassign(previous: WaffleCell[], keys: string[], counts: number[]): WaffleCell[] {
  const bySlot = [...previous].sort((a, b) => a.slot - b.slot);
  const kept = new Map<string, WaffleCell[]>();
  const pool: WaffleCell[] = [];
  const want = new Map(keys.map((k, i) => [k, counts[i] ?? 0]));
  for (const cell of bySlot) {
    const list = cell.key !== null ? (kept.get(cell.key) ?? []) : [];
    if (cell.key !== null && list.length < (want.get(cell.key) ?? 0)) {
      list.push(cell);
      kept.set(cell.key, list);
    } else pool.push(cell);
  }
  const next: WaffleCell[] = [];
  let slot = 0;
  keys.forEach((key, i) => {
    const own = kept.get(key) ?? [];
    while (own.length < (counts[i] ?? 0) && pool.length) own.push(pool.shift()!);
    own.sort((a, b) => a.slot - b.slot).forEach((c) => next.push({ id: c.id, key, slot: slot++ }));
  });
  pool.forEach((c) => next.push({ id: c.id, key: null, slot: slot++ }));
  return next.sort((a, b) => a.id - b.id);
}
