"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-filter-menu.tsx @95bb8b1.

import { type Column, type ColumnFilter, type ColumnFiltersState, type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpIcon, ListFilterIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Input } from "@/components/ui/some-uiux/input";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Select } from "@/components/ui/some-uiux/select";
import type { DataGridFeatures } from "./data-grid-features";
import { getIsInGridScope, useGridScopeRef } from "./data-grid-scope";
import { getDayKey, getDefaultOperator, getFilterValueForOperator, getOperatorsForVariant } from "./data-grid-filters";
import type { FilterOperator, FilterValue } from "./data-grid-types";
import { useDebouncedCallback } from "./use-debounced-callback";

const FILTER_SHORTCUT_KEY = "f";
const REMOVE_FILTER_SHORTCUTS = new Set(["backspace", "delete"]);
const FILTER_DEBOUNCE_MS = 300;
const OPERATORS_WITHOUT_VALUE = new Set(["isEmpty", "isNotEmpty", "isTrue", "isFalse"]);

type FilterInputValue = string | number | string[] | undefined;

export interface DataGridFilterMenuProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  disabled?: boolean;
  className?: string;
}

/** Typed column filters joined with AND: one row per filter (field, operator, value). Ctrl/⌘ + Shift + F toggles it. */
export function DataGridFilterMenu<TData extends RowData>(props: DataGridFilterMenuProps<TData>) {
  return <Subscribe source={props.table.atoms.columnFilters}>{(columnFilters) => <DataGridFilterMenuContent {...props} columnFilters={columnFilters} />}</Subscribe>;
}

function DataGridFilterMenuContent<TData extends RowData>({ table, columnFilters, disabled, className }: DataGridFilterMenuProps<TData> & { columnFilters: ColumnFiltersState }) {
  const scopeRef = useGridScopeRef(table);
  const id = useId();
  const [open, setOpen] = useState(false);

  // getAllColumns() is memoised by the table on its column definitions: new columns rebuild the list.
  const allColumns = table.getAllColumns();
  const { columnLabels, filterable, columnVariants } = useMemo(() => {
    const labels = new Map<string, string>();
    const variants = new Map<string, string>();
    const all: { id: string; label: string }[] = [];
    for (const column of allColumns) {
      if (!column.getCanFilter()) continue;
      const label = column.columnDef.meta?.label ?? column.id;
      labels.set(column.id, label);
      variants.set(column.id, column.columnDef.meta?.variant ?? "text");
      all.push({ id: column.id, label });
    }
    return { columnLabels: labels, filterable: all, columnVariants: variants };
  }, [allColumns]);
  const used = new Set(columnFilters.map((f) => f.id));
  const available = filterable.filter((c) => !used.has(c.id));

  const onFilterAdd = () => {
    const first = available[0];
    if (!first) return;
    const operator = getDefaultOperator(columnVariants.get(first.id) ?? "text");
    table.setColumnFilters((prev) => [...prev, { id: first.id, value: { operator, value: "" } }]);
  };
  const onFilterUpdate = useCallback(
    (filterId: string, updates: Partial<ColumnFilter>) => table.setColumnFilters((prev) => prev.map((filter) => (filter.id === filterId ? { ...filter, ...updates } : filter))),
    [table],
  );
  const onFilterRemove = useCallback((filterId: string) => table.setColumnFilters((prev) => prev.filter((item) => item.id !== filterId)), [table]);
  const onFilterMove = useCallback(
    (index: number, step: number) =>
      table.setColumnFilters((prev) => {
        const to = index + step;
        if (to < 0 || to >= prev.length) return prev;
        const next = [...prev];
        [next[index], next[to]] = [next[to]!, next[index]!];
        return next;
      }),
    [table],
  );
  const onFiltersReset = useCallback(() => table.setColumnFilters(table.initialState.columnFilters ?? []), [table]);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (REMOVE_FILTER_SHORTCUTS.has(event.key.toLowerCase()) && columnFilters.length > 0) {
      event.preventDefault();
      onFiltersReset();
    }
  };

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const t = event.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)) return;
      // Only the grid the person is working in answers (a page can hold several grids).
      if (!getIsInGridScope(table, t)) return;
      if (event.key.toLowerCase() === FILTER_SHORTCUT_KEY && (event.ctrlKey || event.metaKey) && event.shiftKey) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [table]);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      aria-label="Filter"
      align="start"
      className="flex w-[min(640px,calc(100vw-1rem))] flex-col gap-3"
      trigger={
        <Button ref={scopeRef} variant="secondary" size="sm" disabled={disabled} onKeyDown={onTriggerKeyDown} aria-label={columnFilters.length > 0 ? `Filter, ${columnFilters.length} active` : undefined} icon={<ListFilterIcon className="text-muted-foreground" />} className={className}>
          Filter
          {columnFilters.length > 0 && (
            <Badge size="sm" className="ms-0.5 tabular-nums">
              {columnFilters.length}
            </Badge>
          )}
        </Button>
      }
    >
      <div data-grid-popover="" className="contents">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-medium">{columnFilters.length > 0 ? "Filter by" : "No filters applied"}</h2>
          {columnFilters.length === 0 && <p className="text-[12.5px] text-muted-foreground">Add a filter to narrow the rows.</p>}
        </div>
        {columnFilters.length > 0 && (
          <ol aria-label="Filters, all must match" className="-mx-1 flex max-h-[min(400px,60svh)] flex-col gap-3 overflow-y-auto p-1 sm:gap-2">
            {columnFilters.map((filter, index) => (
              <DataGridFilterItem
                key={filter.id}
                table={table}
                filter={filter}
                index={index}
                count={columnFilters.length}
                filterItemId={`${id}-filter-${index}`}
                fields={filterable.filter((c) => c.id === filter.id || !used.has(c.id))}
                columnLabels={columnLabels}
                columnVariants={columnVariants}
                onFilterUpdate={onFilterUpdate}
                onFilterRemove={onFilterRemove}
                onFilterMove={onFilterMove}
              />
            ))}
          </ol>
        )}
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={onFilterAdd} disabled={available.length === 0}>
            Add filter
          </Button>
          {columnFilters.length > 0 && (
            <Button size="sm" variant="secondary" onClick={onFiltersReset}>
              Reset
            </Button>
          )}
        </div>
      </div>
    </Popover>
  );
}

interface DataGridFilterItemProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  filter: ColumnFilter;
  index: number;
  count: number;
  filterItemId: string;
  fields: { id: string; label: string }[];
  columnLabels: Map<string, string>;
  columnVariants: Map<string, string>;
  onFilterUpdate: (filterId: string, updates: Partial<ColumnFilter>) => void;
  onFilterRemove: (filterId: string) => void;
  onFilterMove: (index: number, step: number) => void;
}

function DataGridFilterItem<TData extends RowData>({
  table,
  filter,
  index,
  count,
  filterItemId,
  fields,
  columnLabels,
  columnVariants,
  onFilterUpdate,
  onFilterRemove,
  onFilterMove,
}: DataGridFilterItemProps<TData>) {
  const inputId = `${filterItemId}-input`;
  const label = columnLabels.get(filter.id) ?? filter.id;
  const variant = columnVariants.get(filter.id) ?? "text";
  const filterValue = filter.value as FilterValue | undefined;
  const operator = filterValue?.operator ?? getDefaultOperator(variant);
  const operators = getOperatorsForVariant(variant);
  const needsValue = !OPERATORS_WITHOUT_VALUE.has(operator);
  const column = table.getColumn(filter.id);

  const onFieldChange = (columnId: string) => {
    const newOperator = getDefaultOperator(columnVariants.get(columnId) ?? "text");
    table.setColumnFilters((prev) => prev.map((f) => (f.id === filter.id ? { id: columnId, value: { operator: newOperator, value: "" } } : f)));
  };
  const onOperatorChange = (newOperator: FilterOperator) =>
    onFilterUpdate(filter.id, { value: { operator: newOperator, value: getFilterValueForOperator(filterValue?.value, newOperator), endValue: filterValue?.endValue } });
  const onValueChange = (newValue: FilterInputValue) => onFilterUpdate(filter.id, { value: { operator, value: newValue, endValue: filterValue?.endValue } });
  const onEndValueChange = (newValue: FilterInputValue) =>
    onFilterUpdate(filter.id, { value: { operator, value: filterValue?.value, endValue: newValue as string | number | undefined } });

  return (
    <li
      tabIndex={-1}
      className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-1.5 gap-y-1.5 sm:grid-cols-[3rem_8.5rem_8rem_minmax(10rem,1fr)_auto]"
      onKeyDown={(event) => {
        const t = event.target;
        if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
        if (REMOVE_FILTER_SHORTCUTS.has(event.key.toLowerCase())) {
          event.preventDefault();
          onFilterRemove(filter.id);
        }
      }}
    >
      <span className="text-center text-[12.5px] text-muted-foreground">{index === 0 ? "Where" : "And"}</span>
      <Select size="sm" aria-label={`Filter ${index + 1} field`} className="min-w-0" value={filter.id} onChange={(e) => onFieldChange(e.target.value)} options={fields.map((f) => ({ value: f.id, label: f.label }))} />
      <span className="flex flex-none sm:order-last">
        <Button variant="ghost" size="sm" aria-label={`Move ${label} filter up`} disabled={index === 0} onClick={() => onFilterMove(index, -1)} icon={<ArrowUpIcon />} />
        <Button variant="ghost" size="sm" aria-label={`Move ${label} filter down`} disabled={index === count - 1} onClick={() => onFilterMove(index, 1)} icon={<ArrowDownIcon />} />
        <Button variant="ghost" size="sm" aria-label={`Remove ${label} filter`} onClick={() => onFilterRemove(filter.id)} icon={<Trash2Icon />} />
      </span>
      <Select
        size="sm"
        aria-label={`${label} filter operator`}
        className="col-start-2 col-end-4 min-w-0 sm:col-auto"
        value={operator}
        onChange={(e) => {
          const option = operators.find((item) => item.value === e.target.value);
          if (option) onOperatorChange(option.value);
        }}
        options={operators.map((op) => ({ value: op.value, label: op.label.toLowerCase() }))}
      />
      <div className="col-start-2 col-end-4 min-w-0 sm:col-auto">
        {needsValue && column ? (
          <DataGridFilterInput
            key={`${filter.id}:${operator === "isBetween"}`}
            column={column}
            label={label}
            variant={variant}
            operator={operator}
            value={filterValue?.value}
            inputId={inputId}
            endValue={filterValue?.endValue}
            onValueChange={onValueChange}
            onEndValueChange={onEndValueChange}
          />
        ) : (
          <div id={inputId} aria-hidden="true" className="h-7 w-full rounded-[8px] border border-dashed pointer-coarse:h-9" />
        )}
      </div>
    </li>
  );
}

interface DataGridFilterInputProps<TData extends RowData> {
  column: Column<DataGridFeatures, TData>;
  label: string;
  variant: string;
  operator: FilterOperator;
  value: FilterInputValue;
  inputId: string;
  endValue?: string | number;
  onValueChange: (value: FilterInputValue) => void;
  onEndValueChange: (value: FilterInputValue) => void;
}

/** The filter stores the picked day as "YYYY-MM-DD" (time-zone free); older values may be ISO timestamps. */
function toDayInput(value: unknown): string {
  const key = getDayKey(value);
  if (key === null) return "";
  return `${Math.floor(key / 10000)}-${String(Math.floor(key / 100) % 100).padStart(2, "0")}-${String(key % 100).padStart(2, "0")}`;
}

function DataGridFilterInput<TData extends RowData>({ column, label, variant, operator, value, inputId, endValue, onValueChange, onEndValueChange }: DataGridFilterInputProps<TData>) {
  const [localValue, setLocalValue] = useState(value);
  const [localEndValue, setLocalEndValue] = useState<FilterInputValue>(endValue);
  const debouncedOnChange = useDebouncedCallback((next: FilterInputValue) => onValueChange(next), FILTER_DEBOUNCE_MS);
  const debouncedOnEndValueChange = useDebouncedCallback((next: FilterInputValue) => onEndValueChange(next), FILTER_DEBOUNCE_MS);
  const meta = column.columnDef.meta;
  const selectOptions = meta?.variant === "select" || meta?.variant === "multi-select" ? meta.options : [];
  const isBetween = operator === "isBetween";

  const textInput = (which: "start" | "end", type: "text" | "number", placeholder: string) => (
    <Input
      id={which === "start" ? inputId : `${inputId}-end`}
      size="sm"
      type={type}
      inputMode={type === "number" ? "decimal" : undefined}
      aria-label={`${label} ${which === "start" ? (isBetween ? "from" : "value") : "to"}`}
      placeholder={placeholder}
      className="min-w-0 flex-1"
      value={(which === "start" ? localValue : localEndValue) ?? ""}
      onChange={(event) => {
        const raw = event.target.value;
        const next = raw === "" ? undefined : type === "number" ? Number(raw) : raw;
        if (which === "start") {
          setLocalValue(next);
          debouncedOnChange(next);
        } else {
          setLocalEndValue(next);
          debouncedOnEndValueChange(next);
        }
      }}
    />
  );

  if (variant === "number") {
    return isBetween ? (
      <div className="flex gap-1.5">
        {textInput("start", "number", "Min")}
        {textInput("end", "number", "Max")}
      </div>
    ) : (
      textInput("start", "number", "Value")
    );
  }

  if (variant === "date") {
    const dateInput = (which: "start" | "end") => (
      <Input
        id={which === "start" ? inputId : `${inputId}-end`}
        size="sm"
        type="date"
        aria-label={`${label} ${which === "start" ? (isBetween ? "from" : "date") : "to"}`}
        className="min-w-0 flex-1"
        value={toDayInput(which === "start" ? value : endValue)}
        onChange={(event) => (which === "start" ? onValueChange : onEndValueChange)(event.target.value || undefined)}
      />
    );
    return isBetween ? (
      <div className="flex gap-1.5">
        {dateInput("start")}
        {dateInput("end")}
      </div>
    ) : (
      dateInput("start")
    );
  }

  if ((variant === "select" || variant === "multi-select") && selectOptions.length > 0) {
    if (operator === "isAnyOf" || operator === "isNoneOf") {
      const selected = Array.isArray(value) ? value : [];
      return (
        <fieldset aria-label={`${label} values`} className="flex max-h-28 flex-col gap-1.5 overflow-y-auto rounded-[8px] border px-2.5 py-2 [&_label]:whitespace-nowrap">
          {selectOptions.map((option) => (
            <Checkbox
              key={option.value}
              size="sm"
              label={option.label}
              checked={selected.includes(option.value)}
              onChange={(event) => {
                const next = event.target.checked ? [...selected, option.value] : selected.filter((v) => v !== option.value);
                onValueChange(next.length > 0 ? next : undefined);
              }}
            />
          ))}
        </fieldset>
      );
    }
    return (
      <Select
        id={inputId}
        size="sm"
        aria-label={`${label} value`}
        placeholder="Choose…"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onValueChange(event.target.value || undefined)}
        options={selectOptions.map((option) => ({ value: option.value, label: option.label }))}
      />
    );
  }

  return isBetween ? (
    <div className="flex gap-1.5">
      {textInput("start", "text", "From")}
      {textInput("end", "text", "To")}
    </div>
  ) : (
    textInput("start", "text", "Value")
  );
}
