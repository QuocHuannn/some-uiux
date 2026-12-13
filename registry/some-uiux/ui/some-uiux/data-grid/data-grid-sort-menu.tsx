"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-sort-menu.tsx @95bb8b1.

import { type ColumnSort, type ReactTable, type RowData, type SortingState, Subscribe } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowDownUpIcon, ArrowUpIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Select } from "@/components/ui/some-uiux/select";
import type { DataGridFeatures } from "./data-grid-features";
import { getIsInGridScope, useGridScopeRef } from "./data-grid-scope";

const SORT_SHORTCUT_KEY = "s";
const REMOVE_SORT_SHORTCUTS = new Set(["backspace", "delete"]);
const SORT_ORDERS = [
  { label: "Ascending", value: "asc" },
  { label: "Descending", value: "desc" },
];

export interface DataGridSortMenuProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  disabled?: boolean;
  className?: string;
}

/** Multi-column sort: one row per sort (field, direction, order, remove). Ctrl/⌘ + Shift + S toggles it; Backspace on the trigger resets. */
export function DataGridSortMenu<TData extends RowData>(props: DataGridSortMenuProps<TData>) {
  return <Subscribe source={props.table.atoms.sorting}>{(sorting) => <DataGridSortMenuContent {...props} sorting={sorting} />}</Subscribe>;
}

function swap<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

function DataGridSortMenuContent<TData extends RowData>({ table, sorting, disabled, className }: DataGridSortMenuProps<TData> & { sorting: SortingState }) {
  const scopeRef = useGridScopeRef(table);
  const id = useId();
  const [open, setOpen] = useState(false);
  const onSortingChange = table.setSorting;

  const { columnLabels, sortable, available } = useMemo(() => {
    const labels = new Map<string, string>();
    const sortingIds = new Set(sorting.map((s) => s.id));
    const all: { id: string; label: string }[] = [];
    for (const column of table.getAllColumns()) {
      if (!column.getCanSort()) continue;
      const label = column.columnDef.meta?.label ?? column.id;
      labels.set(column.id, label);
      all.push({ id: column.id, label });
    }
    return { columnLabels: labels, sortable: all, available: all.filter((c) => !sortingIds.has(c.id)) };
  }, [sorting, table]);

  const onSortAdd = () => {
    const first = available[0];
    if (first) onSortingChange((prev) => [...prev, { id: first.id, desc: false }]);
  };
  const onSortUpdate = useCallback(
    (sortId: string, updates: Partial<ColumnSort>) => onSortingChange((prev) => prev.map((sort) => (sort.id === sortId ? { ...sort, ...updates } : sort))),
    [onSortingChange],
  );
  const onSortRemove = useCallback((sortId: string) => onSortingChange((prev) => prev.filter((item) => item.id !== sortId)), [onSortingChange]);
  const onSortMove = useCallback((index: number, step: number) => onSortingChange((prev) => swap(prev, index, index + step)), [onSortingChange]);
  const onSortingReset = useCallback(() => onSortingChange(table.initialState.sorting), [onSortingChange, table.initialState.sorting]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const t = event.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)) return;
      // Only the grid the person is working in answers (a page can hold several grids).
      if (!getIsInGridScope(table, t)) return;
      if (event.key.toLowerCase() === SORT_SHORTCUT_KEY && (event.ctrlKey || event.metaKey) && event.shiftKey) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [table]);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (REMOVE_SORT_SHORTCUTS.has(event.key.toLowerCase()) && sorting.length > 0) {
      event.preventDefault();
      onSortingReset();
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      aria-label="Sort"
      align="start"
      className="flex w-[min(400px,calc(100vw-1rem))] flex-col gap-3"
      trigger={
        <Button ref={scopeRef} variant="secondary" size="sm" disabled={disabled} onKeyDown={onTriggerKeyDown} aria-label={sorting.length > 0 ? `Sort, ${sorting.length} active` : undefined} icon={<ArrowDownUpIcon className="text-muted-foreground" />} className={className}>
          Sort
          {sorting.length > 0 && (
            <Badge size="sm" className="ms-0.5 tabular-nums">
              {sorting.length}
            </Badge>
          )}
        </Button>
      }
    >
      <div data-grid-popover="" className="contents">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-medium">{sorting.length > 0 ? "Sort by" : "No sorting applied"}</h2>
          {sorting.length === 0 && <p className="text-[12.5px] text-muted-foreground">Add a sort to order the rows.</p>}
        </div>
        {sorting.length > 0 && (
          <ol aria-label="Sorts, first applied first" className="-mx-1 flex max-h-72 flex-col gap-2 overflow-y-auto p-1">
            {sorting.map((sort, index) => {
              const label = columnLabels.get(sort.id) ?? sort.id;
              return (
                <li
                  key={sort.id}
                  tabIndex={-1}
                  className="flex items-center gap-1.5"
                  onKeyDown={(event) => {
                    if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
                    if (REMOVE_SORT_SHORTCUTS.has(event.key.toLowerCase())) {
                      event.preventDefault();
                      onSortRemove(sort.id);
                    }
                  }}
                >
                  <Select
                    id={`${id}-field-${index}`}
                    size="sm"
                    aria-label={`Sort ${index + 1} field`}
                    className="min-w-0 flex-1"
                    value={sort.id}
                    onChange={(event) => onSortUpdate(sort.id, { id: event.target.value })}
                    options={sortable.filter((c) => c.id === sort.id || !sorting.some((s) => s.id === c.id)).map((c) => ({ value: c.id, label: c.label }))}
                  />
                  <Select
                    size="sm"
                    aria-label={`${label} sort direction`}
                    className="w-30 flex-none"
                    value={sort.desc ? "desc" : "asc"}
                    onChange={(event) => onSortUpdate(sort.id, { desc: event.target.value === "desc" })}
                    options={SORT_ORDERS}
                  />
                  <span className="flex flex-none">
                    <Button variant="ghost" size="sm" aria-label={`Move ${label} sort up`} disabled={index === 0} onClick={() => onSortMove(index, -1)} icon={<ArrowUpIcon />} />
                    <Button variant="ghost" size="sm" aria-label={`Move ${label} sort down`} disabled={index === sorting.length - 1} onClick={() => onSortMove(index, 1)} icon={<ArrowDownIcon />} />
                    <Button variant="ghost" size="sm" aria-label={`Remove ${label} sort`} onClick={() => onSortRemove(sort.id)} icon={<Trash2Icon />} />
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={onSortAdd} disabled={available.length === 0}>
            Add sort
          </Button>
          {sorting.length > 0 && (
            <Button size="sm" variant="secondary" onClick={onSortingReset}>
              Reset
            </Button>
          )}
        </div>
      </div>
    </Popover>
  );
}
