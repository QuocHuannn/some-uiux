import type { ReactNode } from "react";

/** Git-style change letter at the end of a row: Added, Modified, Deleted, Renamed, Untracked. */
export type FileTreeStatus = "A" | "M" | "D" | "R" | "U";

export interface FileTreeNode {
  name: string;
  /** Children make the node a folder. `[]` is an empty folder. */
  children?: FileTreeNode[];
  /** Stable id. Default: the path, folder names joined with "/" (e.g. `src/app/page.tsx`). */
  id?: string;
  /** 16px icon in place of the built-in file or folder glyph. */
  icon?: ReactNode;
  status?: FileTreeStatus;
  /** Short text at the end of the row, e.g. `+12 −3` or a size. */
  meta?: ReactNode;
  /** Focusable and read out, but not selectable. */
  disabled?: boolean;
}

export interface FileTreeEntry {
  id: string;
  node: FileTreeNode;
  /** 1 for top-level nodes. */
  level: number;
  parent: string | null;
  folder: boolean;
  /** Child ids in display order (folders only). */
  kids: string[];
  setSize: number;
  posInSet: number;
}

export interface FileTreeIndex {
  roots: string[];
  byId: Map<string, FileTreeEntry>;
}

// Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/examples/radix/file-tree-demo.tsx @4057453.

const collator = typeof Intl !== "undefined" ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }) : undefined;

/** Folders first, then names A–Z with numbers in order (`file2` before `file10`). */
export function compareNodes(a: FileTreeNode, b: FileTreeNode): number {
  const fa = a.children !== undefined;
  const fb = b.children !== undefined;
  if (fa !== fb) return fa ? -1 : 1;
  return collator ? collator.compare(a.name, b.name) : a.name.localeCompare(b.name);
}

/** Every node by id, with its level, parent and position among its siblings. */
export function indexTree(items: FileTreeNode[], sort: boolean): FileTreeIndex {
  const byId = new Map<string, FileTreeEntry>();
  const walk = (nodes: FileTreeNode[], parent: string | null, prefix: string, level: number): string[] => {
    const list = sort ? [...nodes].sort(compareNodes) : nodes;
    return list.map((node, i) => {
      const path = prefix ? `${prefix}/${node.name}` : node.name;
      const id = node.id ?? path;
      const entry: FileTreeEntry = { id, node, level, parent, folder: node.children !== undefined, kids: [], setSize: list.length, posInSet: i + 1 };
      byId.set(id, entry);
      if (node.children) entry.kids = walk(node.children, id, path, level + 1);
      return id;
    });
  };
  const roots = walk(items, null, "", 1);
  return { roots, byId };
}

/** The ids a reader can see, top to bottom: roots, and the children of every open folder. */
export function visibleIds(index: FileTreeIndex, expanded: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const walk = (ids: string[]) => {
    for (const id of ids) {
      out.push(id);
      const e = index.byId.get(id);
      if (e?.folder && expanded.has(id)) walk(e.kids);
    }
  };
  walk(index.roots);
  return out;
}

/** Every folder id, for "expand all". */
export function folderIds(index: FileTreeIndex): string[] {
  return [...index.byId.values()].filter((e) => e.folder).map((e) => e.id);
}

/** The folders that hold `id`, nearest last. */
export function ancestorsOf(index: FileTreeIndex, id: string): string[] {
  const out: string[] = [];
  let p = index.byId.get(id)?.parent ?? null;
  while (p !== null) {
    out.unshift(p);
    p = index.byId.get(p)?.parent ?? null;
  }
  return out;
}

/**
 * Type-to-find: the next visible node after `from` whose name starts with `query` (case-insensitive), wrapping around.
 * A query of one repeated letter ("ccc") cycles through the names starting with that letter.
 */
export function typeaheadMatch(index: FileTreeIndex, visible: string[], from: string | null, query: string): string | undefined {
  if (!query) return undefined;
  const q = query.toLocaleLowerCase();
  const single = [...q].every((c) => c === q[0]) ? q[0]! : undefined;
  const start = from === null ? -1 : visible.indexOf(from);
  const n = visible.length;
  // A longer query may still match the current node; a single letter moves on to the next.
  const offset = single !== undefined ? 1 : 0;
  for (let k = 0; k < n; k++) {
    const id = visible[(start + offset + k + n) % n]!;
    const name = index.byId.get(id)?.node.name.toLocaleLowerCase() ?? "";
    if (name.startsWith(single ?? q)) return id;
  }
  return undefined;
}

export const STATUS_LABEL: Record<FileTreeStatus, string> = { A: "Added", M: "Modified", D: "Deleted", R: "Renamed", U: "Untracked" };
