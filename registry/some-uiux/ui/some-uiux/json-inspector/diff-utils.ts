/** Pure parts of the JSON diff: the merged tree of two versions, its rows and the list of changes. No React. */
import { entries, isContainer, pathId, sizeOf, typeOf, type JsonType, type PathPart } from "@/components/ui/some-uiux/json-inspector/json-inspector-utils";

export type DiffStatus = "same" | "changed" | "added" | "removed";

export interface DiffNode {
  id: string;
  path: PathPart[];
  name?: PathPart;
  status: DiffStatus;
  /** Some descendant differs (a container that is itself the same or changed in size). */
  inner: boolean;
  before?: unknown;
  after?: unknown;
  beforeType?: JsonType;
  afterType?: JsonType;
  children?: DiffNode[];
}

/** One visible line. A container that is open also gets a closing row. */
export interface DiffRow {
  id: string;
  node: DiffNode;
  depth: number;
  open: boolean;
  close?: boolean;
  last: boolean;
}

const SEP = "\u001f";
const sameScalar = (a: unknown, b: unknown) => a === b || (a === undefined && b === undefined);

/** Everything under a value as added or removed nodes. */
function whole(value: unknown, path: PathPart[], name: PathPart | undefined, status: "added" | "removed"): DiffNode {
  const type = typeOf(value);
  const node: DiffNode = { id: pathId(path), path, name, status, inner: false, [status === "added" ? "after" : "before"]: value, [status === "added" ? "afterType" : "beforeType"]: type };
  if (isContainer(type)) node.children = entries(value).map(([k, v]) => whole(v, [...path, k], k, status));
  return node;
}

interface Pair {
  b?: unknown;
  a?: unknown;
  hasB?: boolean;
  hasA?: boolean;
}

/** Items of two arrays paired by `key` (items with the same key), or by position without it. */
function pairArrays(before: unknown[], after: unknown[], key?: string): Pair[] {
  if (!key) {
    return Array.from({ length: Math.max(before.length, after.length) }, (_, i): Pair => ({ b: before[i], a: after[i], hasB: i < before.length, hasA: i < after.length }));
  }
  const keyOf = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>)[key] : undefined);
  const out: Pair[] = [];
  const used = new Set<number>();
  const byKey = new Map<unknown, number>();
  before.forEach((v, i) => {
    const k = keyOf(v);
    if (k !== undefined && !byKey.has(k)) byKey.set(k, i);
  });
  let cursor = 0;
  for (const a of after) {
    const k = keyOf(a);
    const bi = k !== undefined ? byKey.get(k) : undefined;
    if (bi === undefined || used.has(bi)) {
      out.push({ a, hasA: true });
      continue;
    }
    // Items of `before` removed since the last match keep their place.
    for (; cursor < bi; cursor++) {
      if (used.has(cursor)) continue;
      used.add(cursor);
      out.push({ b: before[cursor], hasB: true });
    }
    used.add(bi);
    cursor = Math.max(cursor, bi + 1);
    out.push({ b: before[bi], a, hasB: true, hasA: true });
  }
  before.forEach((b, i) => {
    if (!used.has(i)) out.push({ b, hasB: true });
  });
  return out;
}

function diffAt(before: unknown, after: unknown, path: PathPart[], name: PathPart | undefined, arrayKey: string | undefined): DiffNode {
  const bt = typeOf(before);
  const at = typeOf(after);
  const id = pathId(path);
  if (bt !== at || !isContainer(bt)) {
    const same = bt === at && sameScalar(before, after);
    return { id, path, name, status: same ? "same" : "changed", inner: false, before, after, beforeType: bt, afterType: at };
  }
  const children: DiffNode[] = [];
  if (bt === "array") {
    const pairs = pairArrays(before as unknown[], after as unknown[], arrayKey);
    pairs.forEach((p, i) => {
      const cp = [...path, i];
      if (p.hasB && p.hasA) children.push(diffAt(p.b, p.a, cp, i, arrayKey));
      else if (p.hasA) children.push(whole(p.a, cp, i, "added"));
      else children.push(whole(p.b, cp, i, "removed"));
    });
  } else {
    const b = before as Record<string, unknown>;
    const a = after as Record<string, unknown>;
    const keys = Object.keys(a);
    // Removed keys keep the place they had: right after the key that came before them.
    const bKeys = Object.keys(b);
    const order = [...keys];
    bKeys.forEach((k, i) => {
      if (k in a) return;
      let at = 0;
      for (let j = i - 1; j >= 0; j--) {
        const idx = order.indexOf(bKeys[j]!);
        if (idx >= 0) {
          at = idx + 1;
          break;
        }
      }
      order.splice(at, 0, k);
    });
    for (const k of order) {
      const cp = [...path, k];
      if (k in b && k in a) children.push(diffAt(b[k], a[k], cp, k, arrayKey));
      else if (k in a) children.push(whole(a[k], cp, k, "added"));
      else children.push(whole(b[k], cp, k, "removed"));
    }
  }
  const inner = children.some((c) => c.status !== "same" || c.inner);
  return { id, path, name, status: "same", inner, before, after, beforeType: bt, afterType: at, children };
}

export const diffTree = (before: unknown, after: unknown, arrayKey?: string): DiffNode => diffAt(before, after, [], undefined, arrayKey);

/** The changes, in reading order: a changed, added or removed node counts once (an added object is one change). */
export function changesOf(root: DiffNode): DiffNode[] {
  const out: DiffNode[] = [];
  const walk = (n: DiffNode) => {
    if (n.status !== "same") {
      out.push(n);
      return;
    }
    n.children?.forEach(walk);
  };
  walk(root);
  return out;
}

export function countChanges(changes: DiffNode[]) {
  return {
    changed: changes.filter((c) => c.status === "changed").length,
    added: changes.filter((c) => c.status === "added").length,
    removed: changes.filter((c) => c.status === "removed").length,
  };
}

/** Container ids that should start open: the ones with a change somewhere inside. */
export function openByDefault(root: DiffNode): Set<string> {
  const out = new Set<string>();
  const walk = (n: DiffNode) => {
    if (n.children?.length && n.inner) out.add(n.id);
    n.children?.forEach(walk);
  };
  walk(root);
  return out;
}

export const idsAbove = (path: readonly PathPart[]): string[] => path.map((_, i) => pathId(path.slice(0, i)));

/** The rows to show for the open container ids; with `onlyChanges`, just the changes and the containers that lead to them. */
export function diffRows(root: DiffNode, expanded: ReadonlySet<string>, onlyChanges: boolean): DiffRow[] {
  const rows: DiffRow[] = [];
  const shown = (n: DiffNode) => !onlyChanges || n.status !== "same" || n.inner;
  const walk = (n: DiffNode, depth: number, last: boolean) => {
    const open = !!n.children?.length && expanded.has(n.id);
    rows.push({ id: n.id, node: n, depth, open, last });
    if (!open) return;
    const kids = n.children!.filter(shown);
    kids.forEach((c, i) => walk(c, depth + 1, i === kids.length - 1));
    rows.push({ id: `${n.id}${SEP}}`, node: n, depth, open, close: true, last });
  };
  walk(root, 0, true);
  return rows;
}

export const sizeOfNode = (n: DiffNode) => sizeOf(n.status === "removed" ? n.before : n.after);
