// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/masonry.tsx @8385bba.

/** A fixed column count, or counts by container width: `{ 0: 1, 480: 2, 768: 3 }` (min width in px → columns). */
export type MasonryColumns = number | Record<number, number>;

export interface MasonryPlan {
  columns: number;
  columnWidth: number;
  /** Column of each item, in source order. */
  column: number[];
  left: number[];
  top: number[];
  /** Height of the tallest column. */
  height: number;
}

/** Breakpoints as [minWidth, columns], narrowest first. */
export function breakpoints(columns: Record<number, number>): [number, number][] {
  return Object.entries(columns)
    .map(([w, n]) => [Number(w), n] as [number, number])
    .filter(([w, n]) => Number.isFinite(w) && n >= 1)
    .sort((a, b) => a[0] - b[0]);
}

/**
 * How many columns fit `width`. A number or breakpoints win; otherwise as many `minColumnWidth` columns as fit with
 * their gaps (the same count CSS `repeat(auto-fill, minmax(w, 1fr))` gives). Never fewer than one.
 */
export function columnCount(width: number, o: { minColumnWidth: number; columns?: MasonryColumns; maxColumns?: number; gap: number }) {
  let n: number;
  if (typeof o.columns === "number") n = o.columns;
  else if (o.columns) {
    n = 1;
    for (const [w, c] of breakpoints(o.columns)) if (width >= w) n = c;
  } else n = Math.floor((width + o.gap) / (Math.max(1, o.minColumnWidth) + o.gap));
  if (o.maxColumns) n = Math.min(n, o.maxColumns);
  return Math.max(1, Math.floor(n) || 1);
}

/**
 * Places items of the given heights. Default: each goes to the shortest column (the leftmost on a tie), so the
 * columns end close together. `linear`: item i prefers column i mod n, so rows read left to right, and only falls
 * back to the shortest column when that one would run more than 1.5 item heights ahead.
 */
export function placeItems(heights: readonly number[], o: { width: number; columns: number; gap: number; rowGap: number; linear?: boolean }): MasonryPlan {
  const n = Math.max(1, o.columns);
  const columnWidth = Math.max(0, (o.width - o.gap * (n - 1)) / n);
  const ends = new Array<number>(n).fill(0);
  const column: number[] = [];
  const left: number[] = [];
  const top: number[] = [];
  heights.forEach((h, i) => {
    let shortest = 0;
    // Half a pixel of slack, so a sub-pixel difference does not pull an item to the right.
    for (let c = 1; c < n; c++) if ((ends[c] ?? 0) < (ends[shortest] ?? 0) - 0.5) shortest = c;
    let c = shortest;
    if (o.linear) {
      const preferred = i % n;
      if ((ends[preferred] ?? 0) - (ends[shortest] ?? 0) <= h * 1.5) c = preferred;
    }
    column.push(c);
    left.push(c * (columnWidth + o.gap));
    top.push(ends[c] ?? 0);
    ends[c] = (ends[c] ?? 0) + h + o.rowGap;
  });
  const tallest = Math.max(0, ...ends.map((e) => (e > 0 ? e - o.rowGap : 0)));
  return { columns: n, columnWidth, column, left, top, height: tallest };
}

export function samePlan(a: MasonryPlan | null, b: MasonryPlan) {
  if (!a || a.columns !== b.columns || a.height !== b.height || a.columnWidth !== b.columnWidth || a.top.length !== b.top.length) return false;
  for (let i = 0; i < b.top.length; i++) if (a.top[i] !== b.top[i] || a.left[i] !== b.left[i]) return false;
  return true;
}
