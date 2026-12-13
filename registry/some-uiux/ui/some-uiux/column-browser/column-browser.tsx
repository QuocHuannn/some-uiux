"use client";
/** @registry name="column-browser" type="ui" title="Column Browser" description="A hierarchy browsed in side-by-side columns: picking a row opens its children in the next column, a leaf can show a detail column, and the arrow keys walk across and down." */
// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#column-view.html @3fe7293.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface ColumnBrowserNode {
  id: string;
  label: string;
  /** 16px glyph before the label. */
  icon?: ReactNode;
  /** Muted content at the end of the row: a count, a time, a status dot. */
  trailing?: ReactNode;
  /** Present (even empty) on branches: picking the row opens them in the next column. */
  children?: ColumnBrowserNode[];
  /** Shown and announced, never selected. */
  disabled?: boolean;
}

export interface ColumnBrowserProps {
  items: ColumnBrowserNode[];
  /** Name of the browser for screen readers. */
  "aria-label": string;
  /** Ids from a root row down to the selected row (controlled). */
  value?: string[];
  defaultValue?: string[];
  /** The new path and the selected row (null when nothing is selected). */
  onValueChange?: (path: string[], node: ColumnBrowserNode | null) => void;
  /** Enter or a double-click on a row. */
  onOpen?: (node: ColumnBrowserNode, path: ColumnBrowserNode[]) => void;
  /** Detail column for a selected leaf, after the last column. Return null to show none. */
  preview?: (node: ColumnBrowserNode, path: ColumnBrowserNode[]) => ReactNode;
  /** A strip under the columns with the selected path; each step selects its level. */
  pathBar?: boolean;
  /** Column width in px; narrow containers cap it at three quarters of their width. Default 208. */
  columnWidth?: number;
  /** Height of the columns (px or any CSS length). Default 288. */
  height?: number | string;
  /** Shown in the column of a branch with no children. */
  emptyLabel?: ReactNode;
  /** Shown when `items` is empty. */
  empty?: ReactNode;
  className?: string;
}

interface Column {
  parent: ColumnBrowserNode | null;
  nodes: ColumnBrowserNode[];
  depth: number;
}

/** The nodes along `ids`, stopping at the first id that does not resolve or at a disabled node. */
export function resolvePath(items: ColumnBrowserNode[], ids: string[]): ColumnBrowserNode[] {
  const out: ColumnBrowserNode[] = [];
  let level: ColumnBrowserNode[] | undefined = items;
  for (const id of ids) {
    const node: ColumnBrowserNode | undefined = level?.find((n) => n.id === id);
    if (!node || node.disabled) break;
    out.push(node);
    level = node.children;
  }
  return out;
}

/** The columns a path opens: the roots, then the children of every branch on the path. */
export function columnsFor(items: ColumnBrowserNode[], path: ColumnBrowserNode[]): Column[] {
  const cols: Column[] = [{ parent: null, nodes: items, depth: 0 }];
  path.forEach((node, d) => {
    if (node.children) cols.push({ parent: node, nodes: node.children, depth: d + 1 });
  });
  return cols.slice(0, path.length + 1);
}

/** Next enabled index from `from` in direction `dir`, without wrapping; `from` -1 starts before the first. -1 when none. */
export function stepIndex(nodes: Pick<ColumnBrowserNode, "disabled">[], from: number, dir: 1 | -1): number {
  for (let i = from + dir; i >= 0 && i < nodes.length; i += dir) if (!nodes[i]?.disabled) return i;
  return -1;
}

/** Typeahead: the first enabled node after `from` whose label starts with `query`, wrapping. -1 when none. */
export function typeaheadIndex(nodes: Pick<ColumnBrowserNode, "label" | "disabled">[], from: number, query: string): number {
  const q = query.toLowerCase();
  const start = q.length > 1 ? Math.max(from, 0) : from + 1;
  for (let k = 0; k < nodes.length; k++) {
    const i = (start + k) % nodes.length;
    const n = nodes[i];
    if (n && !n.disabled && n.label.toLowerCase().startsWith(q)) return i;
  }
  return -1;
}

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5 flex-none">
    <path d="m6 3.75 4.25 4.25L6 12.25" />
  </svg>
);

const key = (depth: number, id: string) => `${depth}/${id}`;

/** On hover: give `el` (or its `[data-cb-label]` child) a tooltip with its full text only while the text is cut off. */
function titleIfCut(el: HTMLElement) {
  const label = el.querySelector<HTMLElement>("[data-cb-label]") ?? el;
  if (label.scrollWidth > label.clientWidth) label.title = label.textContent ?? "";
  else label.removeAttribute("title");
}

/**
 * Scroll the strip so the selected row's column starts at its left edge; with a detail column, bring that column's
 * right edge into view instead when it can be done without pushing the selected column off the left.
 */
function placeStrip(el: HTMLElement, smooth: boolean) {
  const max = el.scrollWidth - el.clientWidth;
  if (max <= 0) return;
  const colLeft = el.querySelector<HTMLElement>("[data-cb-current]")?.offsetLeft ?? 0;
  const pv = el.querySelector<HTMLElement>("[data-cb-preview]");
  const want = pv ? Math.min(colLeft, pv.offsetLeft + pv.offsetWidth - el.clientWidth) : colLeft;
  el.scrollTo({ left: Math.max(0, Math.min(max, want)), behavior: smooth ? "smooth" : "auto" });
}

/** Keep `row` inside its scrolling column without moving the page. */
function revealRow(row: HTMLElement) {
  const col = row.parentElement;
  if (!col) return;
  if (row.offsetTop < col.scrollTop) col.scrollTop = row.offsetTop - 4;
  else if (row.offsetTop + row.offsetHeight > col.scrollTop + col.clientHeight) col.scrollTop = row.offsetTop + row.offsetHeight - col.clientHeight + 4;
}

/**
 * Miller columns. The first column lists the roots; selecting a row opens its children in the next column, so the
 * whole path stays on screen. Each column is a listbox; the browser is one Tab stop, on the selected row.
 */
export function ColumnBrowser({
  items,
  "aria-label": label,
  value,
  defaultValue,
  onValueChange,
  onOpen,
  preview,
  pathBar = false,
  columnWidth = 208,
  height = 288,
  emptyLabel = "Empty",
  empty = "Nothing here yet.",
  className,
}: ColumnBrowserProps) {
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const path = resolvePath(items, value ?? own);
  const cols = columnsFor(items, path);
  const current = path[path.length - 1] ?? null;
  const baseId = useId();
  const [within, setWithin] = useState(false);
  const rows = useRef(new Map<string, HTMLElement>());
  const scroller = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  const typed = useRef({ text: "", timer: undefined as ReturnType<typeof setTimeout> | undefined });

  useEffect(() => () => clearTimeout(typed.current.timer), []);

  const select = (next: ColumnBrowserNode[], focus: boolean) => {
    const ids = next.map((n) => n.id);
    if (value === undefined) setOwn(ids);
    onValueChange?.(ids, next[next.length - 1] ?? null);
    if (focus) {
      const last = next[next.length - 1];
      focusNext.current = last ? key(next.length - 1, last.id) : null;
    }
  };

  const pathKey = path.map((n) => n.id).join("/");
  const showPreview = !!preview && !!current && !current.children;
  const previewBody = showPreview && current ? preview(current, path) : null;

  /* After a selection: focus the row asked for, and bring the selection (and its detail column) into view. */
  useEffect(() => {
    const want = focusNext.current;
    focusNext.current = null;
    const row = want ? rows.current.get(want) : undefined;
    if (row) {
      row.focus({ preventScroll: true });
      revealRow(row);
    }
    if (scroller.current) placeStrip(scroller.current, !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [pathKey, showPreview]);

  /* A resize (a rotated phone, a narrowed window) keeps the selection in view. */
  const hasItems = items.length > 0;
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => placeStrip(el, false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasItems]);

  const tabStop = current ? key(path.length - 1, current.id) : (() => {
    const first = items.find((n) => !n.disabled);
    return first ? key(0, first.id) : null;
  })();

  const onRowKey = (e: KeyboardEvent<HTMLElement>, col: Column, i: number) => {
    const node = col.nodes[i];
    if (!node) return;
    const upTo = path.slice(0, col.depth);
    const go = (j: number) => {
      e.preventDefault();
      const n = col.nodes[j];
      if (j >= 0 && n) select([...upTo, n], true);
    };
    switch (e.key) {
      case "ArrowDown":
        return go(stepIndex(col.nodes, i, 1));
      case "ArrowUp":
        return go(stepIndex(col.nodes, i, -1));
      case "Home":
      case "PageUp":
        return go(stepIndex(col.nodes, -1, 1));
      case "End":
      case "PageDown":
        return go(stepIndex(col.nodes, col.nodes.length, -1));
      case "ArrowRight": {
        e.preventDefault();
        const j = node.children ? stepIndex(node.children, -1, 1) : -1;
        const child = node.children?.[j];
        if (!node.disabled && child) select([...upTo, node, child], true);
        return;
      }
      case "ArrowLeft": {
        e.preventDefault();
        if (col.depth > 0) select(upTo, true);
        return;
      }
      case "Enter":
        e.preventDefault();
        if (node.disabled) return;
        if (path[col.depth]?.id !== node.id) select([...upTo, node], true);
        onOpen?.(node, [...upTo, node]);
        return;
      case " ":
        if (typed.current.text) break;
        e.preventDefault();
        if (!node.disabled) select([...upTo, node], true);
        return;
    }
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = typed.current;
    clearTimeout(t.timer);
    t.text += e.key;
    t.timer = setTimeout(() => (t.text = ""), 500);
    go(typeaheadIndex(col.nodes, i, t.text));
  };

  // Narrow containers cap columns at three quarters of the width; the selected column shares the width with a
  // detail column instead (45 / 55), so both read in full on a phone.
  const lastDepth = cols.length - 1;
  const hasPreview = showPreview && previewBody != null;
  const colStyle = (depth: number): CSSProperties => {
    const width = `min(${columnWidth}px, ${hasPreview && depth === path.length - 1 ? 45 : 75}cqw)`;
    // A browser without `preview` lets its last column take the rest of the row, so no empty sliver trails it. With
    // `preview` the room stays free for the detail column, so picking a leaf never resizes the column under the pointer.
    return !preview && depth === lastDepth ? { minWidth: width, flexGrow: 1 } : { width };
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-[12px] border border-border bg-card text-foreground", className)}
      onFocus={() => setWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setWithin(false);
      }}
    >
      {items.length === 0 ? (
        <p className="grid place-items-center px-4 text-[13px] text-muted-foreground" style={{ height }}>
          {empty}
        </p>
      ) : (
        <div ref={scroller} className="relative flex min-w-0 snap-x snap-proximity overflow-x-auto overscroll-x-contain [container-type:inline-size]" style={{ height }}>
          {cols.map((col) => {
            const listLabel = col.parent ? col.parent.label : label;
            return (
              <div
                key={key(col.depth, col.parent?.id ?? "")}
                data-cb-current={col.depth === Math.max(path.length - 1, 0) ? "" : undefined}
                className="flex h-full flex-none snap-start flex-col border-r border-border transition-opacity last:border-r-0 duration-(--su-dur-fast) ease-(--su-ease-out) starting:opacity-0 motion-reduce:transition-none"
                style={colStyle(col.depth)}
              >
                {col.nodes.length === 0 ? (
                  <p className="grid flex-1 place-items-center px-3 text-center text-[12.5px] text-muted-foreground">{emptyLabel}</p>
                ) : (
                  <div role="listbox" aria-label={listLabel} aria-orientation="vertical" className="relative flex-1 overflow-y-auto overscroll-contain p-1">
                    {col.nodes.map((node, i) => {
                      const k = key(col.depth, node.id);
                      const inPath = path[col.depth]?.id === node.id;
                      const isCurrent = inPath && col.depth === path.length - 1;
                      const strong = isCurrent && within;
                      const count = node.children?.length;
                      return (
                        <div
                          key={node.id}
                          id={`${baseId}-${k}`}
                          ref={(el) => {
                            if (el) rows.current.set(k, el);
                            else rows.current.delete(k);
                          }}
                          role="option"
                          aria-selected={inPath}
                          aria-disabled={node.disabled || undefined}
                          tabIndex={tabStop === k ? 0 : -1}
                          onPointerEnter={(e) => titleIfCut(e.currentTarget)}
                          onClick={() => {
                            if (node.disabled) return;
                            select([...path.slice(0, col.depth), node], true);
                          }}
                          onDoubleClick={() => {
                            if (!node.disabled) onOpen?.(node, [...path.slice(0, col.depth), node]);
                          }}
                          onKeyDown={(e) => onRowKey(e, col, i)}
                          className={cn(
                            "flex h-7 min-w-0 items-center gap-2 rounded-[7px] px-2 text-[13px] leading-none select-none pointer-coarse:h-9",
                            "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
                            "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                            node.disabled
                              ? "cursor-not-allowed text-muted-foreground"
                              : strong
                                ? "cursor-default bg-primary text-primary-foreground"
                                : inPath
                                  ? "cursor-default bg-foreground/[0.08] text-foreground dark:bg-foreground/[0.12]"
                                  : "cursor-default text-foreground/90 hover:bg-foreground/[0.05]",
                          )}
                        >
                          {node.icon !== undefined && (
                            <span className={cn("flex size-4 flex-none items-center justify-center [&_svg]:size-4", strong ? "text-primary-foreground/80" : "text-muted-foreground")}>{node.icon}</span>
                          )}
                          <span data-cb-label="" className={cn("min-w-0 flex-1 truncate py-1", inPath && "font-medium")}>
                            {node.label}
                          </span>
                          {count !== undefined && <span className="sr-only">, {count === 1 ? "1 item" : `${count} items`}</span>}
                          {node.disabled && <span className="sr-only">, unavailable</span>}
                          {node.trailing !== undefined && (
                            <span className={cn("flex flex-none items-center gap-1.5 text-[12px] tabular-nums", strong ? "text-primary-foreground/80" : "text-muted-foreground")}>{node.trailing}</span>
                          )}
                          {node.children && !node.disabled && (
                            <span className={cn("-mr-0.5 flex", strong ? "text-primary-foreground/80" : "text-muted-foreground")}>
                              <Chevron />
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {hasPreview && current && (
            <section
              key={`preview/${current.id}`}
              data-cb-preview=""
              aria-label={`${current.label} details`}
              className="flex h-full min-w-[min(280px,55cqw)] flex-1 snap-start flex-col overflow-y-auto overscroll-contain transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) starting:opacity-0 motion-reduce:transition-none"
            >
              {previewBody}
            </section>
          )}
        </div>
      )}
      {pathBar && items.length > 0 && (
        <nav aria-label="Path" className="flex h-9 min-w-0 flex-none items-center overflow-x-auto border-t border-border px-2">
          <ol className="m-0 flex min-w-0 list-none items-center gap-0.5 p-0 text-[12.5px]">
            {path.length === 0 && <li className="px-1.5 text-muted-foreground">Nothing selected</li>}
            {path.map((node, d) => {
              const last = d === path.length - 1;
              return (
                <li key={node.id} className="flex min-w-0 items-center gap-0.5">
                  {d > 0 && (
                    <span className="text-muted-foreground/70">
                      <Chevron />
                    </span>
                  )}
                  {last ? (
                    <span aria-current="location" className="max-w-[14rem] truncate px-1.5 font-medium" onPointerEnter={(e) => titleIfCut(e.currentTarget)}>
                      {node.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onPointerEnter={(e) => titleIfCut(e.currentTarget)}
                      onClick={() => select(path.slice(0, d + 1), true)}
                      className={cn("max-w-[10rem] truncate rounded-[6px] px-1.5 py-0.5 text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground", focusRing, "focus-visible:outline-offset-0")}
                    >
                      {node.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
}

export default ColumnBrowser;
