/**
 * How whole sites lie on the page: rows that are always full, and never two alike in a row. Pure, for the server and the
 * browser alike. On a wide page a row is one large picture with two beside it, three thirds, or two halves.
 */

/** "w": alone, across the page. "f": the large one of its row. "h": a half. "t": a third (also the two beside a large one). */
export type RowSize = "w" | "f" | "h" | "t";

export interface RowCell {
  size: RowSize;
  /** Grid area on six columns. */
  area: string;
  /** On two columns (a tablet; the overview on a phone): across both. */
  full: boolean;
  /** One of the two beside a large one. */
  beside?: boolean;
}

/** The rows of three in turn: large left, thirds, large right, thirds. */
const THREES = ["left", "thirds", "right", "thirds"] as const;

/** `mirror`: the first large one stands on the right. */
export function templateRows(n: number, mirror = false): RowCell[] {
  const cells: RowCell[] = [];
  let row = 1;
  let turn = mirror ? 2 : 0;
  const put = (size: RowSize, at: number, column: number, rows: number, columns: number, beside?: boolean) => cells.push({ size, area: `${at} / ${column} / span ${rows} / span ${columns}`, full: false, beside });
  while (cells.length < n) {
    const left = n - cells.length;
    if (left === 1) {
      put("w", row, 1, 1, 6);
      row += 1;
    } else if (left === 2 || left === 4) {
      put("h", row, 1, 1, 3);
      put("h", row, 4, 1, 3);
      row += 1;
    } else {
      const kind = THREES[turn++ % THREES.length];
      if (kind === "thirds") {
        for (const c of [1, 3, 5]) put("t", row, c, 1, 2);
        row += 1;
      } else {
        const side = kind === "left" ? 5 : 1;
        put("f", row, kind === "left" ? 1 : 3, 2, 4);
        put("t", row, side, 1, 2, true);
        put("t", row + 1, side, 1, 2, true);
        row += 2;
      }
    }
  }
  // Two columns: one across, two beside each other, and so on; a last pair stays a pair.
  return cells.map((c, i) => ({ ...c, full: i % 3 === 0 && n - i !== 2 }));
}
