/** @registry part-of="grouped-list" */
import type { ReactNode } from "react";

export interface GroupedItem {
  id: string;
  title?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export interface GroupedGroup<T extends GroupedItem = GroupedItem> {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Overrides the shown count when `items` is a loaded page of more. */
  count?: number;
  items: T[];
}

export const ROW_HEIGHT = { header: 34, item: 36, add: 32 } as const;

export type RowSpec<T extends GroupedItem = GroupedItem> =
  | { kind: "header"; key: string; group: GroupedGroup<T> }
  | { kind: "item"; key: string; group: GroupedGroup<T>; item: T; position: number }
  | { kind: "add"; key: string; group: GroupedGroup<T> };

/** The flat list of visible rows (a collapsed group is its header alone), each row's top offset and the total height. */
export function buildRows<T extends GroupedItem>(groups: GroupedGroup<T>[], collapsed: string[], canAdd: boolean): { rows: RowSpec<T>[]; offsets: number[]; total: number } {
  const rows: RowSpec<T>[] = [];
  for (const group of groups) {
    rows.push({ kind: "header", key: `h:${group.id}`, group });
    if (collapsed.includes(group.id)) continue;
    group.items.forEach((item, i) => rows.push({ kind: "item", key: `i:${group.id}:${item.id}`, group, item, position: i + 1 }));
    if (canAdd) rows.push({ kind: "add", key: `a:${group.id}`, group });
  }
  const offsets: number[] = new Array(rows.length);
  let y = 0;
  rows.forEach((r, i) => {
    offsets[i] = y;
    y += ROW_HEIGHT[r.kind];
  });
  return { rows, offsets, total: y };
}

/** The index of the row that covers `y` (binary search over the row tops). */
export function indexAtOffset(offsets: number[], y: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (offsets[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return Math.max(0, lo);
}

/** The index of the header of the group that the row at `y` belongs to. */
export function headerIndexAt<T extends GroupedItem>(rows: RowSpec<T>[], offsets: number[], y: number): number {
  let i = indexAtOffset(offsets, y);
  while (i > 0 && rows[i]?.kind !== "header") i--;
  return i;
}

/** A finished reorder: `index` is the place in group `to` after the row left its old place. */
export interface GroupedReorder<T extends GroupedItem = GroupedItem> {
  item: T;
  /** Group ids. */
  from: string;
  to: string;
  index: number;
}

/** A place a lifted row can land: group and index, plus the row's top there (in the list without the lifted row). */
export interface DropPoint {
  group: string;
  index: number;
  top: number;
}

/** The groups with `itemId` moved to `index` of group `to` (index counted without the item). */
export function placeItem<T extends GroupedItem>(groups: GroupedGroup<T>[], itemId: string, to: string, index: number): GroupedGroup<T>[] {
  const item = groups.flatMap((g) => g.items).find((i) => i.id === itemId);
  if (!item) return groups;
  return groups.map((g) => {
    const items = g.items.filter((i) => i.id !== itemId);
    if (g.id === to) items.splice(Math.max(0, Math.min(index, items.length)), 0, item);
    return items.length === g.items.length && g.id !== to ? g : { ...g, items };
  });
}

/** Where `itemId` sits: its group id and index. */
export function findItem<T extends GroupedItem>(groups: GroupedGroup<T>[], itemId: string): { group: string; index: number } | null {
  for (const g of groups) {
    const index = g.items.findIndex((i) => i.id === itemId);
    if (index !== -1) return { group: g.id, index };
  }
  return null;
}

/**
 * Every place the lifted row can land, top to bottom: each slot of its own group, or of every open group when
 * `across` is set. Collapsed groups take no drops. `top` is where the row would start once dropped there.
 */
export function dropPoints<T extends GroupedItem>(groups: GroupedGroup<T>[], collapsed: string[], canAdd: boolean, itemId: string, from: string, across: boolean): DropPoint[] {
  const without = groups.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== itemId) }));
  const { rows, offsets } = buildRows(without, collapsed, canAdd);
  const points: DropPoint[] = [];
  rows.forEach((row, i) => {
    if (row.kind !== "header") return;
    const g = row.group;
    if (collapsed.includes(g.id) || (!across && g.id !== from)) return;
    const start = offsets[i] + ROW_HEIGHT.header;
    for (let k = 0; k <= g.items.length; k++) points.push({ group: g.id, index: k, top: start + k * ROW_HEIGHT.item });
  });
  return points;
}
