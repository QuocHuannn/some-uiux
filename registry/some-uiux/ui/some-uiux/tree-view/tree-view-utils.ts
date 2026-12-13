// Pure helpers for TreeView: flatten the nested items once, then answer visibility, range and checkbox questions
// from the index. Exported for tests.
import type { ReactNode } from "react";

export interface TreeViewNode {
  id: string;
  /** Plain text: shown, read by screen readers and matched by type-to-find. */
  label: string;
  /** Muted text after the label (a path, a count, a role). */
  description?: ReactNode;
  icon?: ReactNode;
  /** Right-aligned content: a badge, a count, a status. */
  trailing?: ReactNode;
  /** Child nodes. An empty array is a branch with nothing in it. */
  children?: TreeViewNode[];
  /** Has children that `loadChildren` fetches the first time the node opens. */
  hasChildren?: boolean;
  disabled?: boolean;
}

export interface TreeViewEntry {
  id: string;
  node: TreeViewNode;
  level: number;
  parent: string | null;
  /** Child ids, in order. Empty for a leaf and for a branch that has not loaded yet. */
  kids: string[];
  /** Opens and closes: has children, an empty children array, or children still to load. */
  branch: boolean;
  /** A branch whose children have not been loaded yet. */
  pending: boolean;
  posInSet: number;
  setSize: number;
}

export interface TreeViewIndex {
  roots: string[];
  byId: Map<string, TreeViewEntry>;
}

/** Flattens the items, with children loaded on demand merged in from `loaded`. */
export function indexTree(items: TreeViewNode[], loaded: ReadonlyMap<string, TreeViewNode[]> = new Map()): TreeViewIndex {
  const byId = new Map<string, TreeViewEntry>();
  const walk = (nodes: TreeViewNode[], level: number, parent: string | null): string[] =>
    nodes.map((node, i) => {
      const kidsNodes = node.children ?? loaded.get(node.id);
      const entry: TreeViewEntry = {
        id: node.id,
        node,
        level,
        parent,
        kids: [],
        branch: kidsNodes !== undefined || !!node.hasChildren,
        pending: kidsNodes === undefined && !!node.hasChildren,
        posInSet: i + 1,
        setSize: nodes.length,
      };
      byId.set(node.id, entry);
      if (kidsNodes) entry.kids = walk(kidsNodes, level + 1, node.id);
      return node.id;
    });
  return { roots: walk(items, 1, null), byId };
}

/** Ids of the rows on screen, top to bottom: roots, plus the children of every open branch. */
export function visibleIds(index: TreeViewIndex, expanded: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const walk = (ids: string[]) => {
    for (const id of ids) {
      out.push(id);
      const e = index.byId.get(id);
      if (e && e.branch && expanded.has(id)) walk(e.kids);
    }
  };
  walk(index.roots);
  return out;
}

/** Ids of every branch, for "expand all". */
export function branchIds(index: TreeViewIndex): string[] {
  return [...index.byId.values()].filter((e) => e.branch && !e.pending).map((e) => e.id);
}

/** Ancestors of `id`, outermost first. */
export function ancestorsOf(index: TreeViewIndex, id: string): string[] {
  const out: string[] = [];
  let cur = index.byId.get(id)?.parent ?? null;
  while (cur !== null) {
    out.unshift(cur);
    cur = index.byId.get(cur)?.parent ?? null;
  }
  return out;
}

/** The enabled rows between two visible rows, both ends included, in screen order. */
export function rangeBetween(index: TreeViewIndex, visible: string[], a: string, b: string): string[] {
  let i = visible.indexOf(a);
  let j = visible.indexOf(b);
  if (i < 0) i = j;
  if (j < 0) return [];
  if (i > j) [i, j] = [j, i];
  return visible.slice(i, j + 1).filter((id) => !index.byId.get(id)?.node.disabled);
}

/** The next visible row after `from` whose label starts with `text` (case-insensitive), wrapping round. */
export function typeaheadMatch(index: TreeViewIndex, visible: string[], from: string, text: string): string | undefined {
  const q = text.toLowerCase();
  const start = visible.indexOf(from);
  // A repeated letter (bbb) cycles through rows starting with it.
  const same = q.length > 1 && [...q].every((c) => c === q[0]);
  const needle = same ? q[0]! : q;
  const offset = needle.length === 1 ? 1 : 0;
  for (let k = 0; k < visible.length; k++) {
    const id = visible[(start + offset + k) % visible.length]!;
    if (index.byId.get(id)?.node.label.toLowerCase().startsWith(needle)) return id;
  }
  return undefined;
}

/* ── Checkboxes ── */

export type CheckState = boolean | "mixed";

/** The enabled leaves under `id` (itself when it is a leaf or not loaded yet). Disabled nodes keep their state. */
export function leavesOf(index: TreeViewIndex, id: string): string[] {
  const e = index.byId.get(id);
  if (!e || e.node.disabled) return [];
  if (!e.kids.length) return [id];
  return e.kids.flatMap((k) => leavesOf(index, k));
}

/** Turns a list of checked ids, branches included, into the checked leaves: a checked branch checks everything under it. */
export function normalizeChecked(index: TreeViewIndex, ids: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const id of ids) {
    const e = index.byId.get(id);
    if (!e) continue;
    if (!e.kids.length) out.add(id);
    else for (const leaf of leavesOf(index, id)) out.add(leaf);
  }
  return out;
}

/**
 * Every node's checkbox: a leaf is checked when it is in `leaves`; a branch is checked when all its enabled children
 * are, unchecked when none are, and "mixed" in between.
 */
export function checkStates(index: TreeViewIndex, leaves: ReadonlySet<string>): Map<string, CheckState> {
  const out = new Map<string, CheckState>();
  const visit = (id: string): CheckState => {
    const e = index.byId.get(id)!;
    if (!e.kids.length) {
      const s = leaves.has(id);
      out.set(id, s);
      return s;
    }
    const states = e.kids.map((k) => ({ s: visit(k), off: index.byId.get(k)!.node.disabled }));
    const live = states.filter((x) => !x.off);
    const pool = live.length ? live : states;
    const s: CheckState = pool.every((x) => x.s === true) ? true : pool.every((x) => x.s === false) ? false : "mixed";
    out.set(id, s);
    return s;
  };
  for (const r of index.roots) visit(r);
  return out;
}

/** The leaves after clicking `id`'s checkbox: a checked node unchecks everything under it, otherwise checks it all. */
export function toggleChecked(index: TreeViewIndex, leaves: ReadonlySet<string>, states: ReadonlyMap<string, CheckState>, id: string): Set<string> {
  const next = new Set(leaves);
  const on = states.get(id) !== true;
  for (const leaf of leavesOf(index, id)) {
    if (on) next.add(leaf);
    else next.delete(leaf);
  }
  return next;
}

/** The ids a consumer gets back: every fully checked node, branches included, in tree order. */
export function checkedIds(index: TreeViewIndex, states: ReadonlyMap<string, CheckState>): string[] {
  return [...index.byId.keys()].filter((id) => states.get(id) === true);
}
