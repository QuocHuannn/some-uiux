import type { ReactNode } from "react";

export interface ExpandingSearchItem {
  id: string;
  title: string;
  /** One short line under the title: the type, owner or last edit. */
  meta?: string;
  /** Results gather under this heading, in the order groups first appear in `items`. */
  group?: string;
  icon?: ReactNode;
  /** Extra words that also find this item. */
  keywords?: string[];
}

export interface ExpandingSearchGroup {
  name: string;
  items: ExpandingSearchItem[];
}

// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expanding-search/expanding-search.tsx via https://uiarc.dev/r/expanding-search.json (fetched 2026-12-15).
// Pure parts of Expanding Search: ranking and grouping. No React. Exported for tests.

/**
 * The items that match `query`, best first, at most `limit`: a title that starts with it, then a word in the title that
 * starts with it, then a match inside a word, then a match in the meta line or keywords. Ties keep the original order.
 */
export function rankItems(items: ExpandingSearchItem[], query: string, limit: number): ExpandingSearchItem[] {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return [];
  const scored: { item: ExpandingSearchItem; score: number; order: number }[] = [];
  items.forEach((item, order) => {
    const title = item.title.toLocaleLowerCase();
    const at = title.indexOf(q);
    const extra = [item.meta ?? "", ...(item.keywords ?? [])].some((w) => w.toLocaleLowerCase().includes(q));
    const score = at === 0 ? 0 : at > 0 && /[\s\-/_.]/.test(title[at - 1] ?? "") ? 1 : at > 0 ? 2 : extra ? 3 : -1;
    if (score >= 0) scored.push({ item, score, order });
  });
  return scored
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map((e) => e.item);
}

/** `list` in groups, ordered the way the groups first appear in `source`. Items without a group share an unnamed one. */
export function groupItems(list: ExpandingSearchItem[], source: ExpandingSearchItem[]): ExpandingSearchGroup[] {
  const order = new Map<string, number>();
  source.forEach((item, i) => {
    const name = item.group ?? "";
    if (!order.has(name)) order.set(name, i);
  });
  const groups = new Map<string, ExpandingSearchItem[]>();
  for (const item of list) {
    const name = item.group ?? "";
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups].sort((a, b) => (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0)).map(([name, items]) => ({ name, items }));
}
