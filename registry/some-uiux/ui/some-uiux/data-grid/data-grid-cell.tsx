"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-cell.tsx @ce1f2da.

import type { Cell, RowData, Table } from "@tanstack/react-table";

import { ownerDocument } from "./data-grid-dom";
import { activeElement, contains } from "./data-grid-dom";
import { useIsoLayoutEffect } from "./data-grid-dom";
import { useIsHydrated, useMergedRefs } from "./data-grid-dom";
import { cn } from "@/lib/some-uiux/utils";
import { CircleAlertIcon } from "lucide-react";
import * as React from "react";
import { flushSync } from "react-dom";

import type { DataGridFeatures } from "./data-grid-features";
import type {
  DataGridCellProps,
  StopEditingOptions,
} from "./data-grid-types";
import type { CellFormat } from "./data-grid-utils";

import {
  CELL_TINTS,
  getCellFocusTarget,
  getCellLayoutStyle,
  getIsInGridPopup,
  getSelectionEdgeClassName,
} from "./data-grid-utils";

interface DataGridCellElementProps<TData extends RowData>
  extends DataGridCellProps<TData>, React.ComponentProps<"div"> {
  onCommit?: (options?: StopEditingOptions) => void;
  onCancel?: () => void;
  commitOnEnter?: boolean;
}

export function DataGridCell<TData extends RowData>({
  cell,
  columnIndex,
  isEditing,
  isFocused,
  isSelected,
  selectionEdges,
  isSearchMatch,
  isActiveSearchMatch,
  presence,
  errorMessage,
  readOnly,
  rowHeight,
  width,
  pinned,
  pinnedOffset,
  grow,
  showStartBorder,
  showEndBorder,
  onCommit,
  onCancel,
  onKeyDown: onKeyDownProp,
  commitOnEnter = false,
  className,
  style,
  ref,
  ...props
}: DataGridCellElementProps<TData>) {
  const rowId = cell.row.id;
  const columnId = cell.column.id;
  const errorId = React.useId();
  const isInvalid = errorMessage !== undefined;
  const showError = isInvalid && !isEditing;
  const cellRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, cellRef);

  useIsoLayoutEffect(() => {
    if (!isFocused || isEditing) return;
    const element = cellRef.current;
    const grid = element?.closest('[role="grid"]');
    const doc = ownerDocument(element ?? null);
    const active = activeElement(doc);
    if (!element || !grid || contains(element, active)) return;
    const isPageFocused = !active || active === doc.body;
    const activeGrid = active
      ?.closest('[data-slot="data-grid-cell"]')
      ?.closest('[role="grid"]');
    if (!isPageFocused && active !== grid && activeGrid !== grid) return;
    getCellFocusTarget(element).focus({ preventScroll: true });
  }, [isFocused, isEditing]);

  const isSelectionTinted = isSelected && !isEditing;
  const isTinted = isSelectionTinted || isSearchMatch || isActiveSearchMatch;

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const wasPrevented = event.defaultPrevented;
      onKeyDownProp?.(event);
      if (!wasPrevented && event.defaultPrevented) return;

      if (isEditing) {
        // Enter, Tab and Escape while an IME is composing confirm or cancel the candidate, not the cell.
        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
        const commit = (options?: StopEditingOptions) => {
          event.preventDefault();
          event.stopPropagation();
          if (onCommit) {
            onCommit(options);
          } else {
            cell.table.stopEditing(options);
          }
        };

        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          if (onCancel) {
            onCancel();
          } else {
            cell.table.stopEditing();
          }
        } else if (event.key === "Tab") {
          commit({ direction: event.shiftKey ? "shift+tab" : "tab" });
        } else if (event.key === "Enter") {
          if (commitOnEnter) {
            commit({ moveToNextRow: true });
          } else if (event.ctrlKey || event.metaKey) {
            commit();
          }
        }
        return;
      }

      if (
        event.defaultPrevented ||
        getIsInGridPopup(event.target, event.currentTarget)
      ) {
        return;
      }

      if (
        event.key === "ArrowUp" ||
        event.key === "ArrowDown" ||
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "Home" ||
        event.key === "End" ||
        event.key === "PageUp" ||
        event.key === "PageDown" ||
        event.key === "Tab"
      ) {
        return;
      }

      if (!isFocused || readOnly) return;

      const isPrintable =
        event.key.length === 1 && !event.ctrlKey && !event.metaKey;

      if (event.key === "F2" || event.key === "Enter" || isPrintable) {
        event.preventDefault();
        event.stopPropagation();
        cell.startEditing(isPrintable ? { pendingChar: event.key } : undefined);
      }

      // An IME (Vietnamese Telex, Japanese, Chinese …) starts with a keydown the browser reports as "Process" (229),
      // before the composition. Open the editor now, synchronously, so the composition lands in its text field, and
      // select what is there so the composed text replaces it, like a typed character does.
      const isImeStart =
        (event.key === "Process" || event.nativeEvent.keyCode === 229) &&
        !event.ctrlKey &&
        !event.metaKey;
      if (isImeStart && cell.getCanEdit()) {
        event.stopPropagation();
        flushSync(() => cell.startEditing());
        const editable = cellRef.current?.querySelector<HTMLElement>(
          '[contenteditable="true"], input:not([type="checkbox"]), textarea',
        );
        if (!editable) return;
        editable.focus();
        if (editable instanceof HTMLInputElement || editable instanceof HTMLTextAreaElement) {
          editable.select();
        } else {
          ownerDocument(editable).getSelection()?.selectAllChildren(editable);
        }
      }
    },
    [
      cell,
      onKeyDownProp,
      isFocused,
      isEditing,
      readOnly,
      onCommit,
      onCancel,
      commitOnEnter,
    ],
  );

  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-selected={isSelected}
      aria-invalid={isInvalid || undefined}
      aria-describedby={isInvalid ? errorId : undefined}
      title={showError ? errorMessage : undefined}
      aria-readonly={readOnly || undefined}
      {...props}
      ref={composedRef}
      data-slot="data-grid-cell"
      data-row-id={rowId}
      data-column-id={columnId}
      data-invalid={isInvalid ? "" : undefined}
      data-editing={isEditing ? "" : undefined}
      data-focused={isFocused ? "" : undefined}
      data-selected={isSelected ? "" : undefined}
      data-pinned={pinned || undefined}
      tabIndex={isFocused && !isEditing ? 0 : -1}
      className={cn(
        "h-full px-2 pt-1.75 pb-2 text-start text-[13px] outline-none has-data-[slot=checkbox]:pt-2.5 has-data-[slot=switch]:pt-2.5 **:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:w-fit **:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:max-w-full **:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:wrap-anywhere",
        {
          grow,
          "border-s": showStartBorder,
          "border-e": showEndBorder,
          "ring-1 ring-inset": !isFocused && (!!presence || isInvalid),
          "ring-destructive": isInvalid && !isFocused && !presence,
          "pe-7": showError,
          "ring-inset": isFocused,
          "ring-2 ring-[color:var(--su-accent,var(--primary))] in-data-blurred:ring-0": isFocused,
          "bg-background": !isTinted && !isInvalid,
          [CELL_TINTS.invalid]: isInvalid && !isTinted,
          [CELL_TINTS.tinted]: isTinted || isInvalid,
          [CELL_TINTS.selected]: isSelectionTinted,
          [CELL_TINTS.activeSearchMatch]:
            isActiveSearchMatch && !isSelectionTinted,
          [CELL_TINTS.searchMatch]:
            isSearchMatch && !isActiveSearchMatch && !isSelectionTinted,
          [CELL_TINTS.darkActiveSearchMatch]: isActiveSearchMatch,
          [CELL_TINTS.darkSearchMatch]: isSearchMatch && !isActiveSearchMatch,
          "cursor-default": !isEditing,
          "pointer-coarse:text-base": isEditing,
          "**:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:block **:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:truncate":
            rowHeight === "short",
          "**:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:line-clamp-2":
            rowHeight === "medium",
          "**:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:line-clamp-3":
            rowHeight === "tall",
          "**:data-[slot=data-grid-cell-content]:not-[[contenteditable=true]]:line-clamp-4":
            rowHeight === "extra-tall",
        },
        !isEditing && getSelectionEdgeClassName(selectionEdges),
        className,
      )}
      style={{
        ...getCellLayoutStyle({
          width,
          pinned,
          pinnedOffset,
        }),
        ...(presence && !isFocused
          ? ({ "--tw-ring-color": presence.color } as React.CSSProperties)
          : null),
        ...style,
      }}
      onKeyDown={onKeyDown}
    >
      {props.children}
      {isInvalid && (
        <span id={errorId} hidden>
          {errorMessage}
        </span>
      )}
      {showError && (
        <CircleAlertIcon
          aria-hidden="true"
          className="pointer-events-none absolute end-2 top-2.5 size-3.5 text-destructive"
        />
      )}
    </div>
  );
}

export function useCellValue<TData extends RowData>(
  cell: Cell<DataGridFeatures, TData>,
) {
  const { table } = cell;
  const rowId = cell.row.id;
  const columnId = cell.column.id;

  const subscribe = React.useCallback(
    (onChange: () => void) => table.subscribeCell(rowId, columnId, onChange),
    [table, rowId, columnId],
  );
  const getValue = () => cell.getValue();

  return React.useSyncExternalStore(subscribe, getValue, getValue);
}

export function useCellFormat<TData extends RowData>(
  table: Table<DataGridFeatures, TData>,
): CellFormat {
  const isHydrated = useIsHydrated();
  const { locale } = table.options;
  // The server can't know the browser's locale or timezone, so the server and hydration renders use fixed ones.
  return isHydrated
    ? { locale }
    : { locale: locale ?? "en-US", timeZone: "UTC" };
}
