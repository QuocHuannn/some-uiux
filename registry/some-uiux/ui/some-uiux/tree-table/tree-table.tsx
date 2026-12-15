"use client";
/** @registry name="tree-table" type="ui" title="Tree Table" description="A table whose rows nest: rows open and close with indent guides, parents carry tri-state checkboxes, sorting reorders siblings without breaking the hierarchy, children can load on first open with loading and retry rows, and the keyboard follows the treegrid pattern." */
/*
 * Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/tree-table/tree-table.tsx via https://uiarc.dev/r/tree-table.json (fetched 2026-12-15).
 * Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/tree-table/tree-table.module.css via https://uiarc.dev/r/tree-table.json (fetched 2026-12-15).
 *
 * Changes: kit tokens and Tailwind instead of the CSS module, the kit Checkbox, inline glyphs, and no motion library.
 * Rows that appear rise in with WAAPI (a short stagger per batch), rows that change place glide there with a FLIP on
 * the glide curve (sorting, a branch opening above them or closing), both transform and opacity only and limited to
 * the rows in view, so a 1,000 row tree stays cheap. The guide of the hovered branch lights through the DOM, not React
 * state, so moving the pointer never re-renders the table.
 */

import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

export interface TreeTableRow<T> {
  id: string;
  data: T;
  /** Nested rows. Leave undefined and set `hasChildren` to load them on first open with `loadChildren`. */
  children?: TreeTableRow<T>[];
  /** Marks a row whose children are not loaded yet. */
  hasChildren?: boolean;
}

export interface TreeTableCellContext<T> {
  row: TreeTableRow<T>;
  /** 1 for top level rows. */
  depth: number;
  expanded: boolean;
}

export interface TreeTableColumn<T> {
  id: string;
  header: string;
  cell: (data: T, context: TreeTableCellContext<T>) => ReactNode;
  /** Makes the column sortable. Siblings sort inside their parent, so the hierarchy never breaks. */
  sortValue?: (data: T) => string | number;
  /** A grid track, such as "120px" or "minmax(0, 2fr)". Default "minmax(0, 1fr)". */
  width?: string;
  align?: "start" | "end";
  /** Hides the column while the table is narrower than this many px. */
  hideBelow?: number;
}

export interface TreeTableSort {
  columnId: string;
  direction: "ascending" | "descending";
}

export interface TreeTableProps<T> {
  rows: TreeTableRow<T>[];
  /** The first shown column holds the tree. */
  columns: TreeTableColumn<T>[];
  /** Accessible name of the table. */
  label: string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds a checkbox column. Checking a parent checks everything under it. */
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  sort?: TreeTableSort | null;
  defaultSort?: TreeTableSort | null;
  onSortChange?: (sort: TreeTableSort | null) => void;
  /** Loads the children of a row with `hasChildren` the first time it opens. A rejected promise shows a retry row. */
  loadChildren?: (row: TreeTableRow<T>) => Promise<TreeTableRow<T>[]>;
  /** Names a row for its checkbox and announcements, such as the file or team name. */
  rowLabel?: (data: T) => string;
  /** Called when a row without children is clicked or gets Enter. Parent rows toggle instead. */
  onRowActivate?: (row: TreeTableRow<T>) => void;
  /** Caps the height; the header stays pinned while the body scrolls. */
  maxHeight?: number | string;
  /** Shown when there are no rows. Default "Nothing to show". */
  emptyState?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

type RowLine = { kind: "row"; key: string; row: TreeTableRow<unknown>; depth: number; parentId: string | null; ancestors: string[]; position: number; size: number; expandable: boolean; expanded: boolean };
type PendingLine = { kind: "loading" | "error"; key: string; parentId: string; depth: number; ancestors: string[] };
type Line = RowLine | PendingLine;

const ROW = 44;
const INDENT = 20;
const CHEVRON = 24;
/** More rows than this appearing at once (an expand all over a big tree) skip the entrance. */
const ENTRANCE_CAP = 120;
/** A row that moves further than this glides only the last stretch, so a long collapse does not fling rows across the screen. */
const GLIDE_CAP = 180;

function useControllable<V>(value: V | undefined, initial: V, onChange?: (next: V) => void) {
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? value : inner;
  const set = (next: V) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

/** Ids of every row whose children are known, for an external expand all. */
export function collectExpandableIds<T>(rows: TreeTableRow<T>[], loaded?: Record<string, TreeTableRow<T>[]>): string[] {
  const out: string[] = [];
  const visit = (list: TreeTableRow<T>[]) => {
    for (const row of list) {
      const kids = row.children ?? loaded?.[row.id];
      if (kids?.length) {
        out.push(row.id);
        visit(kids);
      }
    }
  };
  visit(rows);
  return out;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-4 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.75 4.25 4.25L6 12.25" />
  </svg>
);
const Spinner = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn("size-4 animate-spin motion-reduce:animate-[spin_1.6s_linear_infinite]", className)}>
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
    <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export function TreeTable<T>({
  rows,
  columns,
  label,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selectable = false,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  loadChildren,
  rowLabel,
  onRowActivate,
  maxHeight,
  emptyState,
  className,
  ref,
}: TreeTableProps<T>) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const [expandedList, setExpandedList] = useControllable(expandedProp, defaultExpanded, onExpandedChange);
  const [selectedList, setSelectedList] = useControllable(selectedProp, defaultSelected, onSelectedChange);
  const [sort, setSort] = useControllable<TreeTableSort | null>(sortProp, defaultSort, onSortChange);
  const [loaded, setLoaded] = useState<Record<string, TreeTableRow<T>[]>>({});
  const [status, setStatus] = useState<Record<string, "loading" | "error">>({});
  const [focusId, setFocusId] = useState<string | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [live, setLive] = useState("");
  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const selected = useMemo(() => new Set(selectedList), [selectedList]);
  const nameOf = (row: TreeTableRow<T>) => (rowLabel ? rowLabel(row.data) : row.id);

  const kidsOf = (row: TreeTableRow<T>) => row.children ?? loaded[row.id];

  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Kept stable between renders, so a selection or focus change only re-renders the rows it touches.
  const layout = useMemo(() => {
    const shown = columns.filter((column) => width === null || !column.hideBelow || width >= column.hideBelow);
    const template = [selectable ? "44px" : "", ...shown.map((column) => column.width ?? "minmax(0, 1fr)")].filter(Boolean).join(" ");
    const [treeColumn, ...restColumns] = shown;
    return { shown, style: { gridTemplateColumns: template } as CSSProperties, treeColumn, restColumns, selectable };
  }, [columns, width, selectable]);
  const { shown, style, treeColumn, restColumns } = layout;

  // Every row in view, plus a loading or retry line under a parent that is still fetching. Siblings sort inside their
  // parent, so a sorted tree still reads top down.
  const lines = useMemo(() => {
    const out: Line[] = [];
    const sortColumn = sort ? columns.find((column) => column.id === sort.columnId && column.sortValue) : undefined;
    const value = sortColumn?.sortValue;
    const sign = sort?.direction === "descending" ? -1 : 1;
    const order = (list: TreeTableRow<T>[]) =>
      !value
        ? list
        : [...list].sort((a, b) => {
            const x = value(a.data);
            const y = value(b.data);
            return sign * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en-US", { numeric: true }));
          });
    const walk = (list: TreeTableRow<T>[], depth: number, parentId: string | null, ancestors: string[]) => {
      const sorted = order(list);
      sorted.forEach((row, index) => {
        const kids = row.children ?? loaded[row.id];
        const expandable = !!kids?.length || (!!row.hasChildren && !!loadChildren && !kids);
        const open = expanded.has(row.id) && expandable;
        out.push({ kind: "row", key: row.id, row: row as TreeTableRow<unknown>, depth, parentId, ancestors, position: index + 1, size: sorted.length, expandable, expanded: open });
        if (!open) return;
        const next = [...ancestors, row.id];
        if (kids) walk(kids, depth + 1, row.id, next);
        else out.push({ kind: status[row.id] === "error" ? "error" : "loading", key: `${row.id}\u0000pending`, parentId: row.id, depth: depth + 1, ancestors: next });
      });
    };
    walk(rows, 1, null, []);
    return out;
  }, [rows, columns, sort, loaded, status, expanded, loadChildren]);
  const rowLines = useMemo(() => lines.filter((line): line is RowLine => line.kind === "row"), [lines]);
  const byId = useMemo(() => new Map(rowLines.map((line) => [line.key, line])), [rowLines]);

  // Parents, children and every known id, for tri-state selection.
  const index = useMemo(() => {
    const parent = new Map<string, string | null>();
    const children = new Map<string, string[]>();
    const all: string[] = [];
    const visit = (list: TreeTableRow<T>[], parentId: string | null) => {
      for (const row of list) {
        parent.set(row.id, parentId);
        all.push(row.id);
        const kids = row.children ?? loaded[row.id];
        if (kids?.length) {
          children.set(
            row.id,
            kids.map((kid) => kid.id),
          );
          visit(kids, row.id);
        }
      }
    };
    visit(rows, null);
    return { parent, children, all };
  }, [loaded, rows]);
  // A parent is checked when all its known children are, and mixed when only some are.
  const mixed = useMemo(() => {
    const some = new Set<string>();
    const visit = (id: string): boolean => {
      let any = selected.has(id);
      for (const kid of index.children.get(id) ?? []) if (visit(kid)) any = true;
      if (any && !selected.has(id)) some.add(id);
      return any;
    };
    for (const row of rows) visit(row.id);
    return some;
  }, [index, rows, selected]);

  function normalize(next: Set<string>) {
    const settle = (id: string): boolean => {
      const kids = index.children.get(id);
      if (!kids) return next.has(id);
      let every = true;
      for (const kid of kids) if (!settle(kid)) every = false;
      if (every) next.add(id);
      else next.delete(id);
      return every;
    };
    for (const row of rows) settle(row.id);
    return next;
  }
  function descendants(id: string, out: string[] = []): string[] {
    for (const kid of index.children.get(id) ?? []) {
      out.push(kid);
      descendants(kid, out);
    }
    return out;
  }
  function toggleSelect(id: string) {
    const on = !selected.has(id);
    const next = new Set(selected);
    for (const member of [id, ...descendants(id)]) {
      if (on) next.add(member);
      else next.delete(member);
    }
    setSelectedList([...normalize(next)]);
    const line = byId.get(id);
    if (line) setLive(`${nameOf(line.row as TreeTableRow<T>)} ${on ? "selected" : "deselected"}`);
  }
  const allOn = rows.length > 0 && rows.every((row) => selected.has(row.id));
  const someOn = !allOn && selected.size > 0 && index.all.some((id) => selected.has(id));
  function toggleAll() {
    setSelectedList(allOn ? [] : [...normalize(new Set(index.all))]);
    setLive(allOn ? "Selection cleared" : `All ${index.all.length} rows selected`);
  }

  // Latest values for the async load callbacks.
  const latest = useRef({ selected, setSelectedList });
  useEffect(() => {
    latest.current = { selected, setSelectedList };
  });

  function fetchChildren(row: TreeTableRow<T>) {
    if (!loadChildren || status[row.id] === "loading") return;
    setStatus((current) => ({ ...current, [row.id]: "loading" }));
    setLive(`Loading ${nameOf(row)}`);
    loadChildren(row).then(
      (kids) => {
        setLoaded((current) => ({ ...current, [row.id]: kids }));
        setStatus((current) => {
          const next = { ...current };
          delete next[row.id];
          return next;
        });
        setLive(kids.length ? `${kids.length} ${kids.length === 1 ? "row" : "rows"} loaded under ${nameOf(row)}` : `${nameOf(row)} has no rows`);
        // Children that arrive under a checked parent start checked.
        const { selected: now, setSelectedList: select } = latest.current;
        if (now.has(row.id)) {
          const add = (list: TreeTableRow<T>[]): string[] => list.flatMap((kid) => [kid.id, ...(kid.children ? add(kid.children) : [])]);
          select([...new Set([...now, ...add(kids)])]);
        }
      },
      () => {
        setStatus((current) => ({ ...current, [row.id]: "error" }));
        setLive(`Couldn't load ${nameOf(row)}`);
      },
    );
  }
  const fetchRef = useRef(fetchChildren);
  useEffect(() => {
    fetchRef.current = fetchChildren;
  });

  // Rows opened from outside (a controlled expand all) still fetch their children.
  const waiting = lines
    .filter((line) => line.kind === "loading" && !status[line.parentId])
    .map((line) => line.parentId)
    .join("\u0000");
  useEffect(() => {
    if (!waiting) return;
    for (const id of waiting.split("\u0000")) {
      const line = byId.get(id);
      if (line) fetchRef.current(line.row as TreeTableRow<T>);
    }
  }, [waiting, byId]);

  function setOpen(row: TreeTableRow<T>, open: boolean) {
    if (open === expanded.has(row.id)) return;
    const next = new Set(expanded);
    if (open) next.add(row.id);
    else next.delete(row.id);
    setExpandedList([...next]);
    if (open && !kidsOf(row) && row.hasChildren) fetchChildren(row);
  }

  const expandableIds = useMemo(() => collectExpandableIds(rows, loaded), [rows, loaded]);
  const everyOpen = expandableIds.length > 0 && expandableIds.every((id) => expanded.has(id));
  function toggleEverything() {
    setExpandedList(everyOpen ? [] : [...new Set([...expandedList, ...expandableIds])]);
    setLive(everyOpen ? "Collapsed all rows" : "Expanded all rows");
  }

  function cycleSort(column: TreeTableColumn<T>) {
    const next: TreeTableSort | null =
      sort?.columnId !== column.id ? { columnId: column.id, direction: "ascending" } : sort.direction === "ascending" ? { columnId: column.id, direction: "descending" } : null;
    setSort(next);
    setLive(next ? `Sorted by ${column.header}, ${next.direction}` : "Sort cleared");
  }

  // Keep a real row focusable, and pull focus up to the nearest visible ancestor when its row collapses away.
  const current = focusId && byId.has(focusId) ? focusId : null;
  let fallback: string | null = null;
  if (focusId && !current) {
    let id: string | null | undefined = focusId;
    while (id && !byId.has(id)) id = index.parent.get(id);
    fallback = id ?? rowLines[0]?.key ?? null;
  }
  const tabId = current ?? fallback ?? rowLines[0]?.key ?? null;
  // Whether keyboard focus was in the table last. A removed row fires no blur, so this stays true when it vanishes.
  const focusInside = useRef(false);
  useEffect(() => {
    if (!fallback) return;
    // The fallback row is already the Tab stop (tabId); focusing it also records it through its onFocus.
    // Only take focus back when it was lost with the removed row, never from a button that still holds it.
    const active = document.activeElement;
    if (focusInside.current && (!active || active === document.body)) rowRefs.current.get(fallback)?.focus({ preventScroll: true });
  }, [fallback]);

  function focusRow(id: string | undefined) {
    if (!id) return;
    setFocusId(id);
    const node = rowRefs.current.get(id);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: "nearest" });
  }

  function onRowKey(event: ReactKeyboardEvent<HTMLDivElement>, line: RowLine) {
    if (event.target !== event.currentTarget) return;
    const at = rowLines.indexOf(line);
    const row = line.row as TreeTableRow<T>;
    const go = (to: number) => {
      event.preventDefault();
      focusRow(rowLines[Math.max(0, Math.min(rowLines.length - 1, to))]?.key);
    };
    switch (event.key) {
      case "ArrowDown":
        return go(at + 1);
      case "ArrowUp":
        return go(at - 1);
      case "Home":
        return go(0);
      case "End":
        return go(rowLines.length - 1);
      case "PageDown":
        return go(at + 10);
      case "PageUp":
        return go(at - 10);
      case "ArrowRight":
      case "ArrowLeft": {
        event.preventDefault();
        const rtl = rootRef.current ? getComputedStyle(rootRef.current).direction === "rtl" : false;
        const inward = (event.key === "ArrowRight") !== rtl;
        if (inward) {
          if (line.expandable && !line.expanded) setOpen(row, true);
          else if (line.expanded && rowLines[at + 1]?.parentId === line.key) focusRow(rowLines[at + 1]!.key);
        } else if (line.expanded) setOpen(row, false);
        else if (line.parentId) focusRow(line.parentId);
        return;
      }
      case "*": {
        event.preventDefault();
        const siblings = rowLines.filter((other) => other.parentId === line.parentId && other.expandable).map((other) => other.row as TreeTableRow<T>);
        setExpandedList([...new Set([...expandedList, ...siblings.map((sibling) => sibling.id)])]);
        for (const sibling of siblings) if (!kidsOf(sibling) && sibling.hasChildren) fetchChildren(sibling);
        return;
      }
      case " ":
        if (!selectable) return;
        event.preventDefault();
        toggleSelect(line.key);
        return;
      case "Enter":
        event.preventDefault();
        if (status[line.key] === "error") fetchChildren(row);
        else if (line.expandable) setOpen(row, !line.expanded);
        else onRowActivate?.(row);
        return;
      case "a":
      case "A":
        // Always select all, like a grid; the header checkbox and Space clear.
        if (selectable && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          setSelectedList([...normalize(new Set(index.all))]);
          setLive(`All ${index.all.length} rows selected`);
        }
        return;
    }
  }

  // Rows that appear rise in; rows that change place glide there. Only rows near the view animate.
  const order = lines.map((line) => line.key).join("\u0001");
  const boxes = useRef<Map<string, number> | null>(null);
  const runs = useRef(new Map<string, Animation>());
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const reduced = prefersReducedMotion();
    const next = new Map<string, number>();
    const items = grid.querySelectorAll<HTMLElement>(":scope > [data-su-tt-key]");
    for (const el of items) next.set(el.dataset.suTtKey!, el.offsetTop);
    const prev = boxes.current;
    boxes.current = next;
    if (!prev || reduced || typeof Element.prototype.animate !== "function") return;
    const scroller = scrollRef.current!;
    const bounded = scroller.scrollHeight > scroller.clientHeight + 1;
    const rect = grid.getBoundingClientRect();
    const top = bounded ? scroller.scrollTop : -rect.top;
    const bottom = top + (bounded ? scroller.clientHeight : window.innerHeight);
    const near = (y: number) => y + ROW >= top - ROW && y <= bottom + ROW;
    const entering: HTMLElement[] = [];
    for (const el of items) {
      const key = el.dataset.suTtKey!;
      const y = next.get(key)!;
      const was = prev.get(key);
      if (was === undefined) {
        if (near(y)) entering.push(el);
        continue;
      }
      if (was === y || (!near(y) && !near(was))) continue;
      let dy = Math.max(-GLIDE_CAP, Math.min(GLIDE_CAP, was - y));
      const run = runs.current.get(key);
      if (run && run.playState === "running") {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === "none" ? undefined : getComputedStyle(el).transform);
        dy += m.m42;
        run.cancel();
      }
      const a = el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide });
      a.finished.then(() => runs.current.delete(key), () => {});
      runs.current.set(key, a);
    }
    if (entering.length > ENTRANCE_CAP) return;
    entering.forEach((el, i) => {
      el.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: MOTION.base, easing: EASE.out, delay: Math.min(i, 8) * 18, fill: "backwards" });
    });
  }, [order]);
  useEffect(() => {
    const r = runs.current;
    return () => r.forEach((a) => a.cancel());
  }, []);

  // The guide of the branch under the pointer lights up. Written to the DOM so hovering never re-renders the table.
  function lightBranch(line: RowLine | null) {
    const grid = gridRef.current;
    if (!grid) return;
    for (const el of grid.querySelectorAll("[data-su-tt-hover]")) el.removeAttribute("data-su-tt-hover");
    const branch = line ? (line.expanded ? line.key : line.parentId) : null;
    if (!branch) return;
    for (const el of grid.querySelectorAll(`[data-su-tt-guide="${CSS.escape(branch)}"]`)) el.setAttribute("data-su-tt-hover", "");
  }
  const focusLine = current ? byId.get(current) : undefined;
  const focusBranch = focusLine ? (focusLine.expanded ? focusLine.key : focusLine.parentId) : null;

  // Row events go through one stable object that calls the latest handlers, so memoised rows never go stale.
  const act = {
    register: (key: string, node: HTMLDivElement | null) => {
      if (node) rowRefs.current.set(key, node);
      else rowRefs.current.delete(key);
    },
    focus: (key: string) => setFocusId(key),
    click: (line: RowLine) => {
      setFocusId(line.key);
      if (line.expandable) setOpen(line.row as TreeTableRow<T>, !line.expanded);
      else onRowActivate?.(line.row as TreeTableRow<T>);
    },
    toggleOpen: (line: RowLine) => {
      setFocusId(line.key);
      setOpen(line.row as TreeTableRow<T>, !line.expanded);
    },
    select: (key: string) => toggleSelect(key),
    key: (event: ReactKeyboardEvent<HTMLDivElement>, line: RowLine) => onRowKey(event, line),
    light: lightBranch,
  };
  const actRef = useRef(act);
  useEffect(() => {
    actRef.current = act;
  });
  const [handlers] = useState<RowHandlers>(() => ({
    register: (key, node) => actRef.current.register(key, node),
    focus: (key) => actRef.current.focus(key),
    click: (line) => actRef.current.click(line),
    toggleOpen: (line) => actRef.current.toggleOpen(line),
    select: (key) => actRef.current.select(key),
    key: (event, line) => actRef.current.key(event, line),
    light: (line) => actRef.current.light(line),
  }));

  return (
    <div
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      data-slot="tree-table"
      onFocus={() => {
        focusInside.current = true;
      }}
      onBlur={(event) => {
        focusInside.current = !!rootRef.current?.contains(event.relatedTarget as Node | null);
      }}
      className={cn("relative w-full min-w-0 overflow-hidden rounded-xl border bg-card text-[13.5px] text-card-foreground", className)}
    >
      <div ref={scrollRef} className="overflow-auto overscroll-contain [scrollbar-width:thin]" style={{ maxHeight: maxHeight ?? undefined }}>
        <div
          ref={gridRef}
          role="treegrid"
          aria-label={label}
          aria-multiselectable={selectable || undefined}
          className="relative flex min-w-0 flex-col"
        >
          <div role="row" className="sticky top-0 z-[2] grid h-10 items-center border-b bg-card text-xs text-muted-foreground" style={style}>
            {selectable && (
              <div role="columnheader" className="flex h-full items-center justify-center ps-1.5">
                <Checkbox aria-label={allOn ? "Clear selection" : "Select all rows"} checked={allOn} indeterminate={someOn} onChange={toggleAll} disabled={rows.length === 0} />
              </div>
            )}
            {shown.map((column) => {
              const sorted = sort?.columnId === column.id ? sort.direction : undefined;
              const tree = column === treeColumn;
              return (
                <div
                  key={column.id}
                  role="columnheader"
                  aria-sort={column.sortValue ? (sorted ?? "none") : undefined}
                  className={cn("flex h-full min-w-0 items-center gap-1 px-3", tree && "ps-2.5", column.align === "end" && "justify-end")}
                >
                  {tree &&
                    (expandableIds.length > 0 ? (
                      <button
                        type="button"
                        onClick={toggleEverything}
                        aria-label={everyOpen ? "Collapse all" : "Expand all"}
                        title={everyOpen ? "Collapse all" : "Expand all"}
                        className="relative -m-0.5 grid size-7 flex-none place-items-center rounded-md text-muted-foreground outline-none transition-[color,background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.94] motion-reduce:transition-none"
                      >
                        <svg {...S} className={cn("col-start-1 row-start-1 size-4 transition-[opacity,rotate,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", everyOpen ? "rotate-90 scale-75 opacity-0" : "opacity-100")}>
                          <path d="m5 6 3-3 3 3M5 10l3 3 3-3" />
                        </svg>
                        <svg {...S} className={cn("col-start-1 row-start-1 size-4 transition-[opacity,rotate,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", everyOpen ? "opacity-100" : "-rotate-90 scale-75 opacity-0")}>
                          <path d="m5 3 3 3 3-3M5 13l3-3 3 3" />
                        </svg>
                      </button>
                    ) : (
                      <span aria-hidden="true" className="w-6 flex-none" />
                    ))}
                  {column.sortValue ? (
                    <button
                      type="button"
                      data-sorted={sorted ? "" : undefined}
                      onClick={() => cycleSort(column)}
                      className={cn(
                        "group inline-flex h-7 min-w-0 items-center gap-1 rounded-md px-2 -mx-2 font-medium outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-sorted:text-foreground motion-reduce:transition-none",
                        tree && "-me-0",
                        column.align === "end" && "flex-row-reverse",
                      )}
                    >
                      <span className="truncate">{column.header}</span>
                      <svg
                        {...S}
                        className={cn(
                          "size-3.5 flex-none transition-[opacity,rotate,translate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                          sorted ? "opacity-100" : "translate-y-0.5 opacity-0 group-hover:opacity-40 group-focus-visible:opacity-40",
                          sorted === "descending" && "rotate-180",
                        )}
                      >
                        <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
                      </svg>
                    </button>
                  ) : (
                    <span className="truncate font-medium">{column.header}</span>
                  )}
                </div>
              );
            })}
          </div>

          {rowLines.length === 0 && (
            <div role="row" className="grid place-items-center px-4 py-8 text-muted-foreground">
              <div role="gridcell">{emptyState ?? "Nothing to show"}</div>
            </div>
          )}

          {lines.map((line) => {
            if (line.kind !== "row") {
              const parent = byId.get(line.parentId);
              return (
                <div key={line.key} data-su-tt-key={line.key} role="row" aria-level={line.depth} className={cn(ROW_BASE, "h-11")} style={style}>
                  {selectable && <div role="gridcell" />}
                  <div role="gridcell" className="relative flex h-11 min-w-0 items-center ms-2.5 pe-3" style={{ paddingInlineStart: (line.depth - 1) * INDENT }}>
                    <Guides ancestors={line.ancestors} depth={line.depth} active={focusBranch} />
                    {line.kind === "loading" ? (
                      <span className="inline-flex min-w-0 items-center gap-2 whitespace-nowrap text-muted-foreground" style={{ paddingInlineStart: CHEVRON + 4 }}>
                        <Spinner />
                        Loading
                      </span>
                    ) : (
                      <span className="inline-flex min-w-0 items-center gap-2 whitespace-nowrap text-destructive" style={{ paddingInlineStart: CHEVRON + 4 }}>
                        <span className="truncate">Couldn&rsquo;t load</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (!parent) return;
                            // The retry row is replaced by a loading row, so focus waits on the parent row instead of the page.
                            setFocusId(parent.key);
                            rowRefs.current.get(parent.key)?.focus({ preventScroll: true });
                            fetchChildren(parent.row as TreeTableRow<T>);
                          }}
                          aria-label={parent ? `Retry loading ${nameOf(parent.row as TreeTableRow<T>)}` : "Retry"}
                          className="inline-flex h-7 flex-none items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground outline-none transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] motion-reduce:transition-none"
                        >
                          <svg {...S} className="size-3.5">
                            <path d="M13 8a5 5 0 1 1-1.46-3.54M13 3v3h-3" />
                          </svg>
                          Retry
                        </button>
                      </span>
                    )}
                  </div>
                  {restColumns.map((column) => (
                    <div key={column.id} role="gridcell" className={cn("flex h-11 min-w-0 items-center px-3", column.align === "end" && "justify-end")}>
                      {line.kind === "loading" && <span aria-hidden="true" className="h-2.5 w-[min(72px,80%)] animate-pulse rounded-full bg-muted motion-reduce:animate-none" />}
                    </div>
                  ))}
                </div>
              );
            }
            return (
              <DataRow
                key={line.key}
                line={line}
                layout={layout as RowLayout}
                name={nameOf(line.row as TreeTableRow<T>)}
                isOn={selected.has(line.key)}
                isMixed={!selected.has(line.key) && mixed.has(line.key)}
                loading={status[line.key] === "loading"}
                tabbable={tabId === line.key}
                activeGuide={focusBranch && line.ancestors.includes(focusBranch) ? focusBranch : null}
                handlers={handlers}
              />
            );
          })}
        </div>
      </div>
      <p id={`${uid}-live`} aria-live="polite" className="sr-only">
        {live}
      </p>
    </div>
  );
}

const ROW_BASE =
  "relative grid scroll-mt-10 items-center bg-card shadow-[inset_0_-1px_0_color-mix(in_oklab,var(--border)_70%,transparent)] last:shadow-none outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** Indent guides through each ancestor's chevron column; the branch under focus or the pointer darkens. */
function Guides({ ancestors, depth, active }: { ancestors: string[]; depth: number; active: string | null }) {
  return ancestors.slice(0, depth - 1).map((id, level) => (
    <span
      key={id}
      aria-hidden="true"
      data-su-tt-guide={id}
      data-active={id === active || undefined}
      className="pointer-events-none absolute inset-y-0 w-px bg-border transition-colors duration-(--su-dur) ease-(--su-ease-out) data-active:bg-foreground/35 data-su-tt-hover:bg-foreground/35 motion-reduce:transition-none"
      style={{ insetInlineStart: level * INDENT + CHEVRON / 2 }}
    />
  ));
}

interface RowLayout {
  style: CSSProperties;
  treeColumn: TreeTableColumn<unknown> | undefined;
  restColumns: TreeTableColumn<unknown>[];
  selectable: boolean;
}
interface RowHandlers {
  register: (key: string, node: HTMLDivElement | null) => void;
  focus: (key: string) => void;
  click: (line: RowLine) => void;
  toggleOpen: (line: RowLine) => void;
  select: (key: string) => void;
  key: (event: ReactKeyboardEvent<HTMLDivElement>, line: RowLine) => void;
  light: (line: RowLine | null) => void;
}

const DataRow = memo(function DataRow({
  line,
  layout,
  name,
  isOn,
  isMixed,
  loading,
  tabbable,
  activeGuide,
  handlers,
}: {
  line: RowLine;
  layout: RowLayout;
  name: string;
  isOn: boolean;
  isMixed: boolean;
  loading: boolean;
  tabbable: boolean;
  activeGuide: string | null;
  handlers: RowHandlers;
}) {
  const { style, treeColumn, restColumns, selectable } = layout;
  const row = line.row;
  const context: TreeTableCellContext<unknown> = { row, depth: line.depth, expanded: line.expanded };
  return (
    <div
      ref={(node) => handlers.register(line.key, node)}
      data-su-tt-key={line.key}
      role="row"
      aria-level={line.depth}
      aria-posinset={line.position}
      aria-setsize={line.size}
      aria-expanded={line.expandable ? line.expanded : undefined}
      aria-selected={selectable ? isOn : undefined}
      aria-busy={loading || undefined}
      tabIndex={tabbable ? 0 : -1}
      data-selected={isOn || undefined}
      data-expandable={line.expandable || undefined}
      className={cn(
        ROW_BASE,
        "h-11 cursor-default focus-visible:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] data-expandable:cursor-pointer data-selected:bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_9%,var(--card))] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted [@media(hover:hover)_and_(pointer:fine)]:data-selected:hover:bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_13%,var(--card))]",
      )}
      style={style}
      onFocus={(event) => {
        if (event.target === event.currentTarget) handlers.focus(line.key);
      }}
      onPointerEnter={() => handlers.light(line)}
      onPointerLeave={() => handlers.light(null)}
      onClick={() => handlers.click(line)}
      onKeyDown={(event) => handlers.key(event, line)}
    >
      {selectable && (
        <div role="gridcell" className="flex h-11 items-center justify-center ps-1.5" onClick={(event) => event.stopPropagation()}>
          <Checkbox aria-label={`Select ${name}`} tabIndex={-1} checked={isOn} indeterminate={isMixed} onChange={() => handlers.select(line.key)} />
        </div>
      )}
      {treeColumn && (
        <div role="gridcell" className="relative flex h-11 min-w-0 items-center gap-1 ms-2.5 pe-3" style={{ paddingInlineStart: (line.depth - 1) * INDENT }}>
          <Guides ancestors={line.ancestors} depth={line.depth} active={activeGuide} />
          {line.expandable ? (
            <span
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation();
                handlers.toggleOpen(line);
              }}
              className={cn(
                "grid size-6 flex-none place-items-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.07] hover:text-foreground motion-reduce:transition-none rtl:-scale-x-100",
                line.expanded && "text-foreground",
              )}
            >
              {loading ? <Spinner /> : <Chevron open={line.expanded} />}
            </span>
          ) : (
            <span aria-hidden="true" className="w-6 flex-none" />
          )}
          <span className={cn("flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap", line.expandable && "font-medium")}>{treeColumn.cell(row.data, context)}</span>
        </div>
      )}
      {restColumns.map((column) => (
        <div
          key={column.id}
          role="gridcell"
          className={cn("flex h-11 min-w-0 items-center overflow-hidden whitespace-nowrap px-3 text-muted-foreground", column.align === "end" && "justify-end tabular-nums")}
        >
          {column.cell(row.data, context)}
        </div>
      ))}
    </div>
  );
});

export default TreeTable;
