import type { CSSProperties } from "react";
import { wallPlan, type WallCell } from "@/lib/wall";
import "./full-rows.css";

const area = ([row, column, span]: WallCell) => `${row} / ${column} / span ${span} / span ${span}`;

/**
 * A short list of tiles in full rows (`.site-full`): two to a row, and up to four from 1020px. From four tiles on, the ones
 * with the most `merits` are large, just so many that no row ends early; two or three share one row.
 */
export function fullRows(merits: number[]): { style: CSSProperties; cells: { style: CSSProperties; big: boolean }[] } {
  const cols = Math.min(4, merits.length);
  const two = wallPlan(merits, 2);
  const most = wallPlan(merits, cols);
  return {
    style: { "--cols": cols } as CSSProperties,
    cells: merits.map((_, i) => ({ style: { "--at2": area(two[i]), "--at4": area(most[i]) } as CSSProperties, big: most[i][2] === 2 })),
  };
}
