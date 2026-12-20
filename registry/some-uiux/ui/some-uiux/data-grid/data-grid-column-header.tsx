"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-column-header.tsx @6254143.

import { ownerDocument } from "./data-grid-dom";
import { activeElement } from "./data-grid-dom";
import {
  type Column,
  type Header,
  type ReactTable,
  type RowData,
  type SortDirection,
  Subscribe,
  type Table,
} from "@tanstack/react-table";
import { cn } from "@/lib/some-uiux/utils";
import * as React from "react";

import type { DataGridFeatures } from "./data-grid-features";

import { getBadgeListWidth } from "./use-badge-overflow";
import {
  getColumnFitSize,
  getColumnLabel,
  getColumnVariantLabel,
  getIsEventOnScrollbar,
  getIsFileCellData,
} from "./data-grid-utils";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { ArrowLeftIcon, ArrowRightIcon, ChevronDownIcon, ChevronUpIcon, EyeOffIcon, PinIcon, PinOffIcon, XIcon } from "lucide-react";

interface DataGridColumnHeaderProps<
  TData extends RowData,
  TValue,
> {
  className?: string;
  table: ReactTable<DataGridFeatures, TData, unknown>;
  header: Header<DataGridFeatures, TData, TValue>;
}

export function DataGridColumnHeader<TData extends RowData, TValue>(
  props: DataGridColumnHeaderProps<TData, TValue>,
) {
  return (
    <Subscribe
      source={props.table.atoms.columnResizing}
      selector={(columnResizing) => columnResizing.isResizingColumn}
    >
      {(resizingColumnId) => (
        <DataGridColumnHeaderContent
          {...props}
          resizingColumnId={resizingColumnId}
        />
      )}
    </Subscribe>
  );
}

function DataGridColumnHeaderContent<TData extends RowData, TValue>({
  table,
  header,
  resizingColumnId,
  className,
}: DataGridColumnHeaderProps<TData, TValue> & {
  resizingColumnId: string | false;
}) {
  const column = header.column;
  const isAnyColumnResizing = resizingColumnId !== false;
  const label = getColumnLabel(column);
  const canDrag = !!table.options.enableColumnDrag && column.getCanOrder() && !column.columns.length;

  const meta = column.columnDef.meta;
  const columnVariant = getColumnVariantLabel(meta);
  const ColumnIcon = meta?.icon ?? columnVariant?.icon;

  const onTriggerPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (getIsEventOnScrollbar(event)) {
        event.preventDefault();
        return;
      }

      if (event.button === 0 && !canDrag) table.selectColumnCells(column.id);
    },
    [table, column.id, canDrag],
  );

  return (
    <>
      <Menu
        aria-label={`${label} column`}
        width={240}
        items={getColumnMenuItems(column)}
        onSelect={(item) => runColumnMenuItem(column, item)}
        trigger={
          <button
            type="button"
            tabIndex={-1}
            data-column-drag={canDrag ? column.id : undefined}
            className={cn(
              "flex size-full items-center justify-between gap-2 px-3 py-2 text-[13px] font-medium text-foreground/90 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-expanded:bg-muted/60 [&_svg]:size-4",
              canDrag && "cursor-grab select-none data-dragging:bg-muted data-dragging:opacity-50",
              isAnyColumnResizing && "pointer-events-none",
              className,
            )}
            onPointerDown={onTriggerPointerDown}
            onClick={(event) => {
              // Draggable headers select their column on click, so starting a drag does not select it.
              if (canDrag && event.detail > 0 && !getIsEventOnScrollbar(event)) table.selectColumnCells(column.id);
            }}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              {ColumnIcon &&
                (columnVariant ? (
                  <Tooltip content={columnVariant.label} side="top" delay={100}>
                    <span className="flex">
                      <ColumnIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                    </span>
                  </Tooltip>
                ) : (
                  <ColumnIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                ))}
              <span className="truncate">{label}</span>
            </span>
            <ChevronDownIcon aria-hidden="true" className="shrink-0 text-muted-foreground" />
          </button>
        }
      />
      {header.column.getCanResize() && (
        <DataGridColumnResizer
          table={table}
          header={header}
          label={label}
          isResizing={resizingColumnId === column.id}
          isNextColumnPinned={getIsNextColumnPinned(header)}
        />
      )}
    </>
  );
}

type MenuColumn<TData extends RowData, TValue> = Column<DataGridFeatures, TData, TValue>;

function getColumnSides<TData extends RowData, TValue>(column: MenuColumn<TData, TValue>) {
  const isRtl = column.table.options.dir === "rtl";
  return {
    leftStep: isRtl ? 1 : -1,
    left: (isRtl ? "end" : "start") as "start" | "end",
    right: (isRtl ? "start" : "end") as "start" | "end",
  };
}

/** Sort, pin, move and hide rows for one column's header menu (only what the column allows). */
function getColumnMenuItems<TData extends RowData, TValue>(column: MenuColumn<TData, TValue>): MenuSection[] {
  const sections: MenuSection[] = [];
  const sortDirection = column.getIsSorted();
  const pinnedPosition = column.getIsPinned();
  const { leftStep, left, right } = getColumnSides(column);

  if (column.getCanSort()) {
    const items: MenuItem[] = [
      { id: "sort-asc", label: "Sort ascending", kind: "checkbox", keepOpen: false, checked: sortDirection === "asc", icon: <ChevronUpIcon /> },
      { id: "sort-desc", label: "Sort descending", kind: "checkbox", keepOpen: false, checked: sortDirection === "desc", icon: <ChevronDownIcon /> },
    ];
    if (sortDirection) items.push({ id: "sort-clear", label: "Remove sort", icon: <XIcon /> });
    sections.push({ id: "sort", items });
  }
  if (column.getCanPin()) {
    sections.push({
      id: "pin",
      items: (
        [
          ["left", left],
          ["right", right],
        ] as const
      ).map(([side, position]) => {
        const isPinned = pinnedPosition === position;
        return { id: `pin-${position}`, label: isPinned ? `Unpin from ${side}` : `Pin to ${side}`, icon: isPinned ? <PinOffIcon /> : <PinIcon /> };
      }),
    });
  }
  if (column.getCanOrder()) {
    sections.push({
      id: "move",
      items: [
        { id: "move-left", label: "Move left", icon: <ArrowLeftIcon />, disabled: !column.getCanMove(leftStep) },
        { id: "move-right", label: "Move right", icon: <ArrowRightIcon />, disabled: !column.getCanMove(-leftStep) },
      ],
    });
  }
  if (column.getCanHide()) sections.push({ id: "hide", items: [{ id: "hide", label: "Hide column", icon: <EyeOffIcon /> }] });
  return sections;
}

function runColumnMenuItem<TData extends RowData, TValue>(column: MenuColumn<TData, TValue>, item: MenuItem) {
  const { table } = column;
  const { leftStep } = getColumnSides(column);
  const sort = (direction: SortDirection) =>
    table.setSorting((prev) => {
      const next = { id: column.id, desc: direction === "desc" };
      if (!column.getCanMultiSort()) return [next];
      return [next, ...prev.filter((entry) => entry.id !== column.id)].slice(0, table.options.maxMultiSortColCount);
    });

  switch (item.id) {
    case "sort-asc":
      return sort("asc");
    case "sort-desc":
      return sort("desc");
    case "sort-clear":
      return column.clearSorting();
    case "pin-start":
    case "pin-end": {
      const position = item.id === "pin-start" ? "start" : "end";
      return column.pin(column.getIsPinned() === position ? false : position);
    }
    case "move-left":
      return column.move(leftStep);
    case "move-right":
      return column.move(-leftStep);
    case "hide":
      return column.toggleVisibility(false);
  }
}

interface DataGridColumnResizerProps<
  TData extends RowData,
  TValue,
> extends DataGridColumnHeaderProps<TData, TValue> {
  label: string;
  isResizing: boolean;
  isNextColumnPinned: boolean;
}

const DataGridColumnResizer = React.memo(
  DataGridColumnResizerImpl,
  (prev, next) =>
    prev.isResizing === next.isResizing &&
    prev.isNextColumnPinned === next.isNextColumnPinned &&
    prev.label === next.label,
) as typeof DataGridColumnResizerImpl;

function DataGridColumnResizerImpl<TData extends RowData, TValue>({
  table,
  header,
  label,
  isResizing,
  isNextColumnPinned,
}: DataGridColumnResizerProps<TData, TValue>) {
  const defaultColumnDef = table.getDefaultColumnDef();
  const minSize =
    header.column.columnDef.minSize ?? defaultColumnDef.minSize ?? 0;
  const maxSize =
    header.column.columnDef.maxSize ??
    defaultColumnDef.maxSize ??
    Number.POSITIVE_INFINITY;

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  const onResizeStart = React.useCallback(
    (
      event:
        | React.MouseEvent<HTMLDivElement>
        | React.TouchEvent<HTMLDivElement>,
    ) => {
      if (event.type === "mousedown") event.preventDefault();
      if (table.getEditingCell()) {
        const element = activeElement(ownerDocument(event.currentTarget));
        if (element instanceof HTMLElement) element.blur();
        table.stopEditing();
      }
      header.getResizeHandler()(event);
    },
    [header, table],
  );

  const onDoubleClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const column = header.column;
      const gridElement =
        event.currentTarget.closest<HTMLElement>('[role="grid"]');
      const fitSize = gridElement
        ? getColumnFitSize({
            gridElement,
            columnId: column.id,
            minSize,
            maxSize,
            wrapperContentSize: getBadgeColumnContentSize(column, table),
          })
        : null;

      if (fitSize === null) {
        column.resetSize();
        return;
      }

      table.setColumnSizing((prev) => ({ ...prev, [column.id]: fitSize }));
    },
    [header.column, table, minSize, maxSize],
  );

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label} column`}
      aria-valuenow={header.column.getSize()}
      aria-valuemin={minSize}
      aria-valuemax={Number.isFinite(maxSize) ? maxSize : undefined}
      tabIndex={-1}
      className={cn(
        "absolute top-0 h-full w-0.5 cursor-ew-resize touch-none bg-border transition-opacity select-none after:absolute after:inset-y-0 after:content-[''] hover:bg-[color:var(--su-accent,var(--primary))] focus:bg-[color:var(--su-accent,var(--primary))] focus:outline-none",
        isNextColumnPinned
          ? "inset-e-0 after:-inset-s-4 after:inset-e-0"
          : "-inset-e-px after:-inset-x-2",
        isResizing ? "z-30 bg-[color:var(--su-accent,var(--primary))]" : "z-10 opacity-0 hover:opacity-100",
      )}
      onPointerDown={onPointerDown}
      onMouseDown={onResizeStart}
      onTouchStart={onResizeStart}
      onDoubleClick={onDoubleClick}
    />
  );
}

function getBadgeColumnContentSize<TData extends RowData, TValue>(
  column: Column<DataGridFeatures, TData, TValue>,
  table: Table<DataGridFeatures, TData>,
): number {
  const meta = column.columnDef.meta;
  if (meta?.variant !== "multi-select" && meta?.variant !== "file") {
    return 0;
  }

  const labelByValue = new Map(
    meta.variant === "multi-select"
      ? meta.options.map((option) => [option.value, option.label])
      : [],
  );

  let contentSize = 0;
  for (const row of table.getRowModel().rows) {
    const value = row.getValue(column.id);
    if (!Array.isArray(value)) continue;

    const rowContentSize =
      meta.variant === "multi-select"
        ? getBadgeListWidth({
            items: value
              .filter((item): item is string => typeof item === "string")
              .map((item) => labelByValue.get(item) ?? item)
              .filter(Boolean),
            getLabel: (label) => label,
          })
        : getBadgeListWidth({
            items: value.filter(getIsFileCellData),
            getLabel: (file) => file.name,
            cacheKeyPrefix: "file",
            iconSize: 12,
            maxWidth: 100,
          });
    contentSize = Math.max(contentSize, rowContentSize);
  }

  return contentSize;
}

function getIsNextColumnPinned<TData extends RowData, TValue>(
  header: Header<DataGridFeatures, TData, TValue>,
) {
  return !!header.headerGroup?.headers[header.index + 1]?.column.getIsPinned();
}
