"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-cell-variants.tsx @ce1f2da.
// Upstream moved its popover editors into an in-grid layer (f69d543, 8eb9ad2, de83cc1); the kit editors use DataGridPopover instead.

import type { RowData } from "@tanstack/react-table";

import { ownerDocument } from "./data-grid-dom";
import { platform } from "./data-grid-dom";
import { activeElement, contains } from "./data-grid-dom";
import { useIsoLayoutEffect } from "./data-grid-dom";
import { useTimeout } from "./data-grid-dom";
import { cn } from "@/lib/some-uiux/utils";
import * as React from "react";

import type {
  ColumnSelectOption,
  DataGridCellProps,
  FileCellData,
  StopEditingOptions,
} from "./data-grid-types";

import { useBadgeOverflow } from "./use-badge-overflow";
import { useDebouncedCallback } from "./use-debounced-callback";
import {
  createFileObjectUrl,
  execInsertText,
  formatDateForDisplay,
  formatDateToString,
  formatFileSize,
  formatNumberForDisplay,
  getBooleanCellValue,
  getCalendarLocale,
  getCellKey,
  getColumnLabel,
  getColumnVariantOptions,
  getDateCellValue,
  getFileIcon,
  getFilesCellValue,
  getLineCount,
  getNumberCellValue,
  getOptionCellValue,
  getOptionsCellValue,
  getTextCellValue,
  getUrlHref,
  insertTextAtSelection,
  moveCaretToEdge,
  moveCaretToEnd,
  parseLocalDate,
  replaceEditableText,
  serializeCellValue,
} from "./data-grid-utils";
import {
  DataGridCell,
  useCellFormat,
  useCellValue,
} from "./data-grid-cell";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Calendar } from "@/components/ui/some-uiux/calendar/calendar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { switchVariants } from "@/components/ui/some-uiux/switch";
import { DATA_GRID_BADGE_CLASS_NAME, DATA_GRID_OVERFLOW_BADGE_CLASS_NAME } from "./data-grid-cell-preview";
import { CellOptionList, useOptionCursor, type CellOption } from "./data-grid-listbox";
import { notifyGrid } from "./data-grid-notify";
import { DataGridPopover, type DataGridPopoverEvent, type DataGridPopoverProps } from "./data-grid-popover";
import { UploadIcon, XIcon } from "lucide-react";

const CELL_BORDER_WIDTH = 1;
const CELL_EDITOR_CLASS_NAME = "max-w-[calc(100vw-0.5rem)] rounded-[10px] p-0 transition-none";

export function ShortTextCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { onCommit, onCancel, textProps } = useEditableText(props);

  return (
    <DataGridCell<TData>
      {...props}
      onCommit={onCommit}
      onCancel={onCancel}
      commitOnEnter
    >
      <EditableText {...textProps} />
    </DataGridCell>
  );
}

export function LongTextCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, isEditing, readOnly } = props;
  const initialValue = getTextCellValue(useCellValue(cell));
  const { value, setDraftValue, clearDraft } = useCellDraft({
    key: initialValue,
    fallback: initialValue,
    enabled: isEditing,
  });
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const editStartValueRef = React.useRef(initialValue);
  const isCancelingRef = React.useRef(false);
  const wasEditingRef = React.useRef(false);

  React.useEffect(() => {
    if (isEditing && !wasEditingRef.current) {
      editStartValueRef.current = initialValue;
      isCancelingRef.current = false;
    }
    wasEditingRef.current = isEditing;
  }, [isEditing, initialValue]);

  const debouncedSave = useDebouncedCallback((newValue: string) => {
    if (!readOnly) {
      cell.setValue(newValue);
    }
  }, 300);

  const onSave = React.useCallback(
    (options?: StopEditingOptions) => {
      debouncedSave.cancel();
      if (isCancelingRef.current) {
        cell.table.stopEditing(options);
        return;
      }
      if (!readOnly && value !== initialValue) {
        cell.setValue(value);
      }
      clearDraft();
      cell.table.stopEditing(options);
    },
    [cell, value, initialValue, readOnly, debouncedSave, clearDraft],
  );

  const onCancel = React.useCallback(() => {
    debouncedSave.cancel();
    isCancelingRef.current = true;
    clearDraft();
    const editStartValue = editStartValueRef.current;
    if (!readOnly && getTextCellValue(cell.getValue()) !== editStartValue) {
      cell.setValue(editStartValue);
    }
    cell.table.stopEditing();
  }, [cell, readOnly, debouncedSave, clearDraft]);

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (open && !readOnly) {
        cell.startEditing();
      } else {
        onSave();
      }
    },
    [cell, readOnly, onSave],
  );

  const onOpenFocus = React.useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.focus();
    const length = textarea.value.length;
    textarea.setSelectionRange(length, length);

    const pendingChar = getPendingChar(cell);
    if (pendingChar) {
      requestAnimationFrame(() => {
        const textarea = textareaRef.current;
        if (textarea && activeElement(ownerDocument(textarea)) === textarea) {
          insertTextAtSelection(textarea, pendingChar);
          textarea.scrollTop = textarea.scrollHeight;
        }
      });
    } else {
      textarea.scrollTop = textarea.scrollHeight;
    }
  }, [cell]);

  const onBlur = React.useCallback(() => onSave(), [onSave]);

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = event.target.value;
      setDraftValue(newValue);
      debouncedSave(newValue);
    },
    [debouncedSave, setDraftValue],
  );

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      onCommit={onSave}
      onCancel={onCancel}
    >
      <CellEditorPopover
        cell={cell}
        open={isEditing}
        readOnly={readOnly}
        containerRef={containerRef}
        side="bottom"
        className="w-[min(400px,calc(100vw-1rem))]"
        onOpenChange={onOpenChange}
        onOpenFocus={onOpenFocus}
        overlap
      >
        <textarea
          aria-label={getColumnLabel(cell.column)}
          placeholder="Enter text…"
          className="block max-h-75 min-h-37.5 w-full resize-none overflow-y-auto bg-transparent px-2.5 pt-2 pb-2 text-[13px] leading-relaxed outline-none placeholder:text-muted-foreground"
          ref={textareaRef}
          value={value}
          onBlur={onBlur}
          onChange={onChange}
        />
      </CellEditorPopover>
      <span data-slot="data-grid-cell-content" dir="auto">
        {value}
      </span>
    </DataGridCell>
  );
}

export function NumberCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, isEditing, readOnly } = props;
  const initialValue = getNumberCellValue(useCellValue(cell));
  const { locale } = useCellFormat(cell.table);
  const { value, setDraftValue, clearDraft } = useCellDraft({
    key: initialValue,
    fallback: String(initialValue ?? ""),
    enabled: isEditing,
  });
  const inputRef = React.useRef<HTMLInputElement>(null);
  const isCancelingRef = React.useRef(false);
  const prevIsEditingRef = React.useRef(false);

  const numberMeta = getColumnVariantOptions(cell.column, "number");
  const min = numberMeta?.min;
  const max = numberMeta?.max;
  const step = numberMeta?.step;
  const format = numberMeta?.format;
  const displayNumber = getNumberCellValue(value);
  const inputMode =
    min !== undefined && min >= 0
      ? Number.isInteger(min) && (step === undefined || Number.isInteger(step))
        ? "numeric"
        : "decimal"
      : undefined;

  const onSave = React.useCallback(
    (options?: StopEditingOptions) => {
      const numValue = value === "" ? null : Number(value);
      if (!readOnly && numValue !== initialValue) {
        cell.setValue(numValue);
      }
      clearDraft();
      cell.table.stopEditing(options);
    },
    [cell, initialValue, value, readOnly, clearDraft],
  );

  const onBlur = React.useCallback(() => {
    // Escape blurs too, and the typed value hasn't been cleared by then.
    if (isCancelingRef.current) {
      isCancelingRef.current = false;
      cell.table.stopEditing();
      return;
    }
    onSave();
  }, [cell, onSave]);

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setDraftValue(event.target.value);
    },
    [setDraftValue],
  );

  const onCancel = React.useCallback(() => {
    clearDraft();
    isCancelingRef.current = true;
    inputRef.current?.blur();
  }, [clearDraft]);

  const onInputKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      const edge = getInlineNavigationEdge(event);
      if (!edge) return;

      const isPageKey = event.key === "PageUp" || event.key === "PageDown";
      // Gecko keeps input selection private, so only block keys that scroll.
      if (platform.isGecko) {
        if (isPageKey || (platform.isMac && !event.shiftKey)) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const input = event.currentTarget;
      const selection = ownerDocument(input).getSelection();
      if (selection && typeof selection.modify === "function") {
        selection.modify(
          event.shiftKey ? "extend" : "move",
          edge === "start" ? "backward" : "forward",
          "lineboundary",
        );
      }
      input.scrollLeft =
        edge === "start"
          ? 0
          : getComputedStyle(input).direction === "rtl"
            ? -input.scrollWidth
            : input.scrollWidth;
    },
    [],
  );

  React.useEffect(() => {
    const wasEditing = prevIsEditingRef.current;
    prevIsEditingRef.current = isEditing;

    if (isEditing && !wasEditing && inputRef.current) {
      isCancelingRef.current = false;
      inputRef.current.focus();

      const pendingChar = getPendingChar(cell);
      if (pendingChar) {
        inputRef.current.select();
        if (!execInsertText(pendingChar)) {
          setDraftValue(pendingChar);
        }
      }
    }
  }, [cell, isEditing, setDraftValue]);

  return (
    <DataGridCell<TData>
      {...props}
      onCommit={onSave}
      onCancel={onCancel}
      commitOnEnter
    >
      {isEditing ? (
        <input
          aria-label={getColumnLabel(cell.column)}
          type="number"
          inputMode={inputMode}
          ref={inputRef}
          min={min}
          max={max}
          step={step}
          className="w-full [appearance:textfield] border-none bg-transparent p-0 outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          defaultValue={value}
          onChange={onChange}
          onBlur={onBlur}
          onKeyDown={onInputKeyDown}
        />
      ) : (
        <span
          data-slot="data-grid-cell-content"
          dir="auto"
          className="tabular-nums"
        >
          {displayNumber === null
            ? ""
            : formatNumberForDisplay(displayNumber, format, locale)}
        </span>
      )}
    </DataGridCell>
  );
}

export function UrlCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, isEditing, isFocused } = props;
  const { value, onCommit, onCancel, textProps } = useEditableText({
    ...props,
    parse: parseUrlText,
  });

  const onWrapperKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        !isEditing &&
        isFocused &&
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey)
      ) {
        event.preventDefault();
        if (!value) return;
        const href = getUrlHref(value);
        if (href) {
          window.open(href, "_blank", "noopener,noreferrer");
        } else {
          toastDangerousUrl(cell.table);
        }
      }
    },
    [cell, isEditing, isFocused, value],
  );

  const onLinkClick = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (isEditing) {
        event.preventDefault();
        return;
      }

      const href = getUrlHref(value);
      if (!href) {
        event.preventDefault();
        toastDangerousUrl(cell.table);
        return;
      }

      event.stopPropagation();
    },
    [cell, isEditing, value],
  );

  const displayValue = isEditing ? "" : value;
  const urlHref = displayValue ? getUrlHref(displayValue) : "";
  const isDangerousUrl = displayValue && !urlHref;

  return (
    <DataGridCell<TData>
      {...props}
      onCommit={onCommit}
      onCancel={onCancel}
      onKeyDown={onWrapperKeyDown}
      commitOnEnter
    >
      {!isEditing && displayValue ? (
        <div
          data-slot="data-grid-cell-content"
          dir="auto"
          className="size-full overflow-hidden"
        >
          <a
            data-focused={isFocused && !isDangerousUrl ? "" : undefined}
            data-invalid={isDangerousUrl ? "" : undefined}
            tabIndex={-1}
            href={urlHref}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-[color:var(--su-accent,var(--primary))] underline decoration-current/30 underline-offset-2 hover:decoration-current/60 data-focused:text-foreground data-focused:decoration-foreground/50 data-focused:hover:decoration-foreground/70 data-invalid:cursor-not-allowed data-invalid:text-destructive data-invalid:decoration-destructive/50 data-invalid:hover:decoration-destructive/70"
            onClick={onLinkClick}
          >
            {displayValue}
          </a>
        </div>
      ) : (
        <EditableText {...textProps} />
      )}
    </DataGridCell>
  );
}

export function BooleanCell<TData extends RowData>(
  props: Omit<DataGridCellProps<TData>, "isEditing">,
) {
  const { cell, isFocused, readOnly } = props;
  const value = getBooleanCellValue(useCellValue(cell));
  const control =
    getColumnVariantOptions(cell.column, "boolean")?.control ?? "checkbox";
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mouseDownStateRef = React.useRef<
    "focused" | "unfocused" | "dragged" | null
  >(null);

  const onCheckedChange = React.useCallback(
    (checked: boolean) => {
      if (readOnly) return;
      cell.setValue(checked);
    },
    [cell, readOnly],
  );

  const onWrapperKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        isFocused &&
        !readOnly &&
        (event.key === " " || event.key === "Enter")
      ) {
        event.preventDefault();
        event.stopPropagation();
        onCheckedChange(!value);
      }
    },
    [isFocused, value, onCheckedChange, readOnly],
  );

  const onWrapperMouseDown = React.useCallback(
    (event: React.MouseEvent) => {
      if (event.button !== 0) return;
      mouseDownStateRef.current =
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        isFocused &&
        !cell.table.getHasCellRangeSelection() &&
        !cell.table.getHasRowSelection()
          ? "focused"
          : "unfocused";
    },
    [cell, isFocused],
  );

  const onWrapperMouseLeave = React.useCallback(() => {
    if (
      mouseDownStateRef.current === "focused" &&
      cell.table.getCellDragAnchor()
    ) {
      mouseDownStateRef.current = "dragged";
    }
  }, [cell]);

  const onWrapperClick = React.useCallback(
    (event: React.MouseEvent) => {
      const mouseDownState = mouseDownStateRef.current;
      mouseDownStateRef.current = null;
      if (readOnly || mouseDownState === "unfocused") return;
      if (mouseDownState === null && !isFocused) return;
      event.preventDefault();
      event.stopPropagation();
      if (mouseDownState !== "dragged") onCheckedChange(!value);
    },
    [isFocused, value, onCheckedChange, readOnly],
  );

  const onControlClick = React.useCallback((event: React.MouseEvent) => {
    event.stopPropagation();
  }, []);

  const onControlMouseDown = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      event.stopPropagation();
      event.preventDefault();
      mouseDownStateRef.current = null;
      cell.table.clearRowSelection();
      cell.table.setFocusedCell(cell.row.id, cell.column.id);
      cell.table.setEditingCell(null);
      containerRef.current?.focus();
    },
    [cell],
  );

  const onControlDoubleClick = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      event.stopPropagation();
    },
    [],
  );

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      isEditing={false}
      onMouseDown={onWrapperMouseDown}
      onMouseLeave={onWrapperMouseLeave}
      onClick={onWrapperClick}
      onKeyDown={onWrapperKeyDown}
      className="flex size-full justify-center"
    >
      {control === "switch" ? (
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-label={getColumnLabel(cell.column)}
          tabIndex={-1}
          disabled={readOnly}
          className={cn(switchVariants({ on: value }), "h-4 w-7 disabled:cursor-default disabled:opacity-60")}
          onClick={(event) => {
            onControlClick(event);
            onCheckedChange(!value);
          }}
          onMouseDown={onControlMouseDown}
          onDoubleClick={onControlDoubleClick}
        >
          <span aria-hidden="true" className={cn("size-3 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-[translate] duration-(--su-dur) ease-(--su-ease-inout) rtl:-scale-x-100", value && "translate-x-3 rtl:-translate-x-3")} />
        </button>
      ) : (
        <Checkbox
          aria-label={getColumnLabel(cell.column)}
          tabIndex={-1}
          className="pt-0.5"
          checked={value}
          onChange={(event) => onCheckedChange(event.target.checked)}
          onClick={onControlClick}
          onMouseDown={onControlMouseDown}
          onDoubleClick={onControlDoubleClick}
          disabled={readOnly}
        />
      )}
    </DataGridCell>
  );
}

const NO_OPTIONS: ColumnSelectOption[] = [];

export function SelectCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, isEditing, readOnly } = props;
  const value = getOptionCellValue(useCellValue(cell));
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();
  const options =
    getColumnVariantOptions(cell.column, "select")?.options ?? NO_OPTIONS;

  const onValueChange = React.useCallback(
    (newValue: string) => {
      if (readOnly) return;
      cell.setValue(newValue);
      cell.table.stopEditing();
    },
    [cell, readOnly],
  );

  const onOpenFocus = React.useCallback(() => {
    listRef.current?.focus({ preventScroll: true });
  }, []);

  const displayLabel = value ? getOptionLabel(options, value) : null;

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      onMouseDown={isEditing ? onEditingCellMouseDown : undefined}
    >
      <CellEditorPopover
        cell={cell}
        open={isEditing}
        readOnly={readOnly}
        containerRef={containerRef}
        className="w-(--su-anchor-width) min-w-40"
        onOpenFocus={onOpenFocus}
      >
        {isEditing ? (
          <SelectOptions
            listId={listId}
            listRef={listRef}
            label={getColumnLabel(cell.column)}
            options={options}
            value={value ?? null}
            onPick={onValueChange}
          />
        ) : null}
      </CellEditorPopover>
      {displayLabel ? (
        <span
          data-slot="data-grid-cell-content"
          dir="auto"
          className={cn(DATA_GRID_BADGE_CLASS_NAME, "h-auto min-h-4.5 py-px leading-4 whitespace-pre-wrap")}
        >
          {displayLabel}
        </span>
      ) : null}
    </DataGridCell>
  );
}

function SelectOptions({
  listId,
  listRef,
  label,
  options,
  value,
  onPick,
}: {
  listId: string;
  listRef: React.RefObject<HTMLDivElement | null>;
  label: string;
  options: CellOption[];
  value: string | null;
  onPick: (value: string) => void;
}) {
  const cursor = useOptionCursor(
    options.length,
    options.findIndex((option) => option.value === value),
  );
  const typed = React.useRef({ text: "", at: 0 });

  return (
    <CellOptionList
      ref={listRef}
      id={listId}
      label={label}
      options={options}
      active={cursor.active}
      onActiveChange={cursor.setActive}
      isSelected={(v) => v === value}
      onPick={onPick}
      focusable
      onKeyDown={(event) => {
        if (cursor.onKeyDown(event, (index) => onPick(options[index]!.value))) return;
        // Type to jump to the first option starting with the typed text.
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const t = typed.current;
          t.text = event.timeStamp - t.at < 600 ? t.text + event.key.toLowerCase() : event.key.toLowerCase();
          t.at = event.timeStamp;
          const match = options.findIndex((option) => option.label.toLowerCase().startsWith(t.text));
          if (match >= 0) cursor.setActive(match);
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    />
  );
}

export function MultiSelectCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, width, rowHeight, isEditing, readOnly } = props;
  const rowId = cell.row.id;
  const columnId = cell.column.id;
  const rawValue = useCellValue(cell);
  const cellValue = React.useMemo(
    () => getOptionsCellValue(rawValue),
    [rawValue],
  );

  const cellKey = getCellKey(rowId, columnId);

  const {
    value: selectedValues,
    setDraftValue: setDraftValues,
    clearDraft,
  } = useCellDraft({ key: cellValue, fallback: cellValue });
  const {
    value: searchValue,
    setDraftValue: onSearchValueChange,
    clearDraft: clearSearch,
  } = useCellDraft({ key: cellKey, fallback: "" });
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const options =
    getColumnVariantOptions(cell.column, "multi-select")?.options ?? NO_OPTIONS;

  const commitValues = React.useCallback(
    (newValues: string[]) => {
      setDraftValues(newValues);
      queueMicrotask(() => {
        cell.setValue(newValues);
        clearDraft();
        inputRef.current?.focus();
      });
    },
    [cell, setDraftValues, clearDraft],
  );

  const onValueChange = React.useCallback(
    (value: string) => {
      if (readOnly) return;
      commitValues(
        selectedValues.includes(value)
          ? selectedValues.filter((v) => v !== value)
          : [...selectedValues, value],
      );
      clearSearch();
    },
    [readOnly, commitValues, selectedValues, clearSearch],
  );

  const removeValue = React.useCallback(
    (valueToRemove: string, event?: React.MouseEvent) => {
      if (readOnly) return;
      event?.stopPropagation();
      event?.preventDefault();
      commitValues(selectedValues.filter((v) => v !== valueToRemove));
    },
    [readOnly, commitValues, selectedValues],
  );

  const clearAll = React.useCallback(() => {
    if (readOnly) return;
    clearDraft();
    cell.setValue([]);
    queueMicrotask(() => inputRef.current?.focus());
  }, [cell, readOnly, clearDraft]);

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) clearSearch();
      setCellEditing(cell, open, readOnly);
    },
    [cell, readOnly, clearSearch],
  );

  const onOpenFocus = React.useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const onCommit = React.useCallback(
    (options?: StopEditingOptions) => {
      clearSearch();
      cell.table.stopEditing(options);
    },
    [cell, clearSearch],
  );

  const onCancel = React.useCallback(() => {
    clearDraft();
    clearSearch();
    cell.table.stopEditing();
  }, [cell, clearDraft, clearSearch]);

  const onInputKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === "Backspace" && searchValue === "") {
        event.preventDefault();
        if (selectedValues.length > 0) {
          commitValues(selectedValues.slice(0, -1));
        } else {
          queueMicrotask(() => inputRef.current?.focus());
        }
      }
      if (event.key === "Escape") {
        event.stopPropagation();
      }
    },
    [searchValue, selectedValues, commitValues],
  );

  const displayLabels = selectedValues
    .map((value) => getOptionLabel(options, value))
    .filter(Boolean);

  const selectedValuesSet = React.useMemo(
    () => new Set(selectedValues),
    [selectedValues],
  );

  const lineCount = getLineCount(rowHeight);

  const { visibleItems: visibleLabels, hiddenCount: hiddenBadgeCount } =
    useBadgeOverflow({
      items: displayLabels,
      getLabel: (label) => label,
      containerWidth: width,
      lineCount,
    });

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      onCommit={onCommit}
      onCancel={onCancel}
    >
      {isEditing ? (
        <CellEditorPopover
          cell={cell}
          open={isEditing}
          readOnly={readOnly}
          containerRef={containerRef}
          className="w-[min(300px,calc(100vw-1rem))] min-w-(--su-anchor-width)"
          onOpenChange={onOpenChange}
          onOpenFocus={onOpenFocus}
          overlap
        >
          <MultiSelectEditor
            label={getColumnLabel(cell.column)}
            options={options}
            selectedValues={selectedValues}
            selectedValuesSet={selectedValuesSet}
            searchValue={searchValue}
            onSearchValueChange={onSearchValueChange}
            inputRef={inputRef}
            onInputKeyDown={onInputKeyDown}
            onToggle={onValueChange}
            onRemove={removeValue}
            onClearAll={clearAll}
          />
        </CellEditorPopover>
      ) : null}
      {displayLabels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-1 overflow-hidden">
          {visibleLabels.map((label, index) => (
            <span
              key={selectedValues[index]}
              className={cn(
                DATA_GRID_BADGE_CLASS_NAME,
                hiddenBadgeCount > 0 &&
                  index === visibleLabels.length - 1 &&
                  "max-w-[calc(100%-2.75rem)]",
              )}
            >
              <span dir="auto" className="truncate">
                {label}
              </span>
            </span>
          ))}
          {hiddenBadgeCount > 0 && <OverflowBadge count={hiddenBadgeCount} />}
        </div>
      ) : null}
    </DataGridCell>
  );
}

interface MultiSelectEditorProps {
  label: string;
  options: CellOption[];
  selectedValues: string[];
  selectedValuesSet: Set<string>;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onToggle: (value: string) => void;
  onRemove: (value: string, event?: React.MouseEvent) => void;
  onClearAll: () => void;
}

const CLEAR_ALL = "\u0000clear-all";

function MultiSelectEditor({
  label,
  options,
  selectedValues,
  selectedValuesSet,
  searchValue,
  onSearchValueChange,
  inputRef,
  onInputKeyDown,
  onToggle,
  onRemove,
  onClearAll,
}: MultiSelectEditorProps) {
  const listId = React.useId();
  const query = searchValue.trim().toLowerCase();
  const filtered = React.useMemo(
    () =>
      query
        ? options.filter((option) => option.label.toLowerCase().includes(query))
        : options,
    [options, query],
  );
  const rows: CellOption[] =
    selectedValues.length > 0 && !query
      ? [...filtered, { value: CLEAR_ALL, label: "Clear all" }]
      : filtered;
  const cursor = useOptionCursor(rows.length, 0);
  const isComposingRef = React.useRef(false);

  const pick = (value: string) => {
    if (value === CLEAR_ALL) onClearAll();
    else onToggle(value);
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1.5">
        {selectedValues.map((value) => {
          const optionLabel = getOptionLabel(options, value);
          return (
            <Badge
              key={value}
              size="sm"
              onRemove={() => onRemove(value)}
              removeLabel={`Remove ${optionLabel}`}
            >
              {optionLabel}
            </Badge>
          );
        })}
        <input
          ref={inputRef}
          role="combobox"
          aria-label={`Search ${label}`}
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            cursor.active >= 0 ? `${listId}-opt-${cursor.active}` : undefined
          }
          value={searchValue}
          placeholder={selectedValues.length > 0 ? undefined : "Search…"}
          className="h-6 min-w-16 flex-1 bg-transparent px-1 text-[13px] outline-none placeholder:text-muted-foreground pointer-coarse:text-base"
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={(event) => {
            isComposingRef.current = false;
            onSearchValueChange(event.currentTarget.value);
            cursor.setActive(0);
          }}
          onChange={(event) => {
            onSearchValueChange(event.target.value);
            if (!isComposingRef.current) cursor.setActive(0);
          }}
          onKeyDown={(event) => {
            if (cursor.onKeyDown(event, (index) => pick(rows[index]!.value), { space: false })) return;
            // Escape bubbles on to the cell, which cancels the edit and closes the editor.
            if (event.key === "Escape") return;
            onInputKeyDown(event);
          }}
        />
      </div>
      <CellOptionList
        id={listId}
        label={label}
        options={rows}
        active={cursor.active}
        onActiveChange={cursor.setActive}
        isSelected={(value) => selectedValuesSet.has(value)}
        onPick={pick}
        multiple
      />
    </div>
  );
}

export function DateCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, isEditing, readOnly } = props;
  const cellValue = useCellValue(cell);
  const value = getDateCellValue(cellValue);
  const cellFormat = useCellFormat(cell.table);
  // The grid's locale, or the reader's once hydrated (useCellFormat pins en-US for the server render), names the
  // weekdays and decides which day the week starts on.
  const calendarLocale = getCalendarLocale(cellFormat.locale);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isInvalidDate = value !== "" && !parseLocalDate(value);

  const selectedDate = value ? (parseLocalDate(value) ?? undefined) : undefined;

  const onDateSelect = React.useCallback(
    (date: Date | undefined) => {
      if (!date || readOnly) return;

      cell.setValue(formatDateToString(date));
      cell.table.stopEditing();
    },
    [cell, readOnly],
  );

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      onMouseDown={isEditing ? onEditingCellMouseDown : undefined}
    >
      <CellEditorPopover
        cell={cell}
        open={isEditing}
        readOnly={readOnly}
        containerRef={containerRef}
        className="w-auto"
        onOpenFocus={noop}
      >
        {isEditing ? (
          <div className="p-2">
            <Calendar
              autoFocus
              mode="single"
              locale={calendarLocale.lang}
              weekStartsOn={calendarLocale.weekStartsOn}
              defaultMonth={selectedDate}
              value={selectedDate ? { from: selectedDate } : null}
              onComplete={(range) => onDateSelect(range.from ?? undefined)}
            />
          </div>
        ) : null}
      </CellEditorPopover>
      <span
        data-slot="data-grid-cell-content"
        dir="auto"
        data-invalid={isInvalidDate ? "" : undefined}
        className="data-invalid:text-destructive"
      >
        {formatDateForDisplay(cellValue, cellFormat)}
      </span>
    </DataGridCell>
  );
}

export function FileCell<TData extends RowData>(
  props: DataGridCellProps<TData>,
) {
  const { cell, width, rowHeight, isEditing, readOnly } = props;

  const labelId = React.useId();
  const descriptionId = React.useId();

  const rowId = cell.row.id;
  const columnId = cell.column.id;
  const cellKey = getCellKey(rowId, columnId);
  const rawValue = useCellValue(cell);
  const cellValue = React.useMemo(
    () => getFilesCellValue(rawValue),
    [rawValue],
  );

  const fileMeta = getColumnVariantOptions(cell.column, "file");
  const maxFileSize = fileMeta?.maxFileSize ?? 10 * 1024 * 1024;
  const maxFiles = fileMeta?.maxFiles ?? 10;
  const accept = fileMeta?.accept;
  const multiple = fileMeta?.multiple ?? false;

  const {
    value: uploadingFiles,
    setDraftValue: setUploadingFiles,
    clearDraft: clearUploadingFiles,
  } = useCellDraft<FileCellData[] | null>({ key: cellKey, fallback: null });
  const [deletingIds, setDeletingIds] = React.useState<Set<string>>(new Set());
  const {
    value: error,
    setDraftValue: setError,
    clearDraft: clearError,
  } = useCellDraft<string | null>({ key: cellValue, fallback: null });
  const errorTimeout = useTimeout();

  const files = React.useMemo(
    () => (uploadingFiles ? [...cellValue, ...uploadingFiles] : cellValue),
    [cellValue, uploadingFiles],
  );
  const uploadingIds = React.useMemo(
    () => new Set(uploadingFiles?.map((file) => file.id)),
    [uploadingFiles],
  );
  const isPending = uploadingFiles !== null || deletingIds.size > 0;

  const acceptedTypes = React.useMemo(
    () => (accept ? accept.split(",").map((t) => t.trim()) : null),
    [accept],
  );

  const flashError = React.useCallback(
    (message: string, toastOptions?: { description?: string }) => {
      setError(message);
      notifyGrid(cell.table, { tone: "danger", title: message, description: toastOptions?.description });
      errorTimeout.start(2000, clearError);
    },
    [cell, setError, clearError, errorTimeout],
  );

  const addFiles = React.useCallback(
    async (newFiles: File[]) => {
      if (readOnly || isPending || newFiles.length === 0) return;
      clearError();

      if (maxFiles && cellValue.length + newFiles.length > maxFiles) {
        flashError(`Maximum ${maxFiles} files allowed`);
        return;
      }

      const accepted: { file: File; data: FileCellData }[] = [];
      const rejected: { name: string; reason: string }[] = [];

      for (const file of newFiles) {
        const reason = validateFile(file, maxFileSize, acceptedTypes);
        if (reason) {
          rejected.push({ name: file.name, reason });
          continue;
        }
        accepted.push({
          file,
          data: {
            id: crypto.randomUUID(),
            name: file.name,
            size: file.size,
            type: file.type,
            url: undefined,
          },
        });
      }

      const firstRejected = rejected[0];
      if (firstRejected) {
        const truncatedName =
          firstRejected.name.length > 20
            ? `${firstRejected.name.slice(0, 20)}...`
            : firstRejected.name;

        flashError(firstRejected.reason, {
          description:
            rejected.length === 1
              ? `"${truncatedName}" has been rejected`
              : `"${truncatedName}" and ${rejected.length - 1} more rejected`,
        });
      }

      if (accepted.length === 0) return;

      setUploadingFiles(accepted.map(({ data }) => data));

      let uploadedFiles: FileCellData[];

      if (cell.table.options.uploadFiles) {
        try {
          uploadedFiles = await cell.table.options.uploadFiles({
            files: accepted.map(({ file }) => file),
            rowId,
            columnId,
          });
        } catch (error) {
          notifyGrid(cell.table, {
            tone: "danger",
            title:
              error instanceof Error
                ? error.message
                : `Failed to upload ${accepted.length} file${accepted.length !== 1 ? "s" : ""}`,
          });
          clearUploadingFiles();
          return;
        }
      } else {
        uploadedFiles = accepted.map(({ file, data }) => ({
          ...data,
          url: createFileObjectUrl(cell.table, file),
        }));
      }

      cell.setValue([
        ...getFilesCellValue(cell.getValue()),
        ...uploadedFiles.filter((file) => file.url !== undefined),
      ]);
      clearUploadingFiles();
    },
    [
      cell,
      cellValue,
      maxFiles,
      maxFileSize,
      acceptedTypes,
      flashError,
      rowId,
      columnId,
      readOnly,
      isPending,
      clearError,
      setUploadingFiles,
      clearUploadingFiles,
    ],
  );

  const deleteFiles = React.useCallback(
    async (fileIds: string[]) => {
      if (readOnly || isPending) return;
      clearError();

      const filesToDelete = cellValue.filter((file) =>
        fileIds.includes(file.id),
      );
      if (filesToDelete.length === 0) return;

      const idsToDelete = new Set(filesToDelete.map((file) => file.id));
      setDeletingIds(idsToDelete);

      if (cell.table.options.deleteFiles) {
        try {
          await cell.table.options.deleteFiles({
            fileIds: [...idsToDelete],
            rowId,
            columnId,
          });
        } catch (error) {
          notifyGrid(cell.table, {
            tone: "danger",
            title:
              error instanceof Error
                ? error.message
                : filesToDelete.length === 1
                  ? `Failed to delete ${filesToDelete[0]?.name}`
                  : "Failed to delete files",
          });
          setDeletingIds(new Set());
          return;
        }
      }

      cell.setValue(
        getFilesCellValue(cell.getValue()).filter(
          (file) => !idsToDelete.has(file.id),
        ),
      );
      setDeletingIds(new Set());
    },
    [cell, cellValue, rowId, columnId, readOnly, isPending, clearError],
  );

  const containerRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const dropzoneRef = React.useRef<HTMLDivElement>(null);

  const onDropFiles = React.useCallback(
    (droppedFiles: File[]) => void addFiles(droppedFiles),
    [addFiles],
  );

  const { isDragActive: isDraggingOver, dropTargetProps: cellDropProps } =
    useFileDropTarget(onDropFiles);
  const { isDragActive: isDragging, dropTargetProps: dropzoneDropProps } =
    useFileDropTarget(onDropFiles);

  const onDropzoneClick = React.useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onDropzoneKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onDropzoneClick();
      }
    },
    [onDropzoneClick],
  );

  const onFileInputChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(event.target.files ?? []);
      void addFiles(selectedFiles);
      event.target.value = "";
    },
    [addFiles],
  );

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      clearError();
      setCellEditing(cell, open, readOnly);
    },
    [cell, readOnly, clearError],
  );

  const onEscapeKeyDown = React.useCallback((event: Event) => {
    event.stopPropagation();
  }, []);

  const onOpenFocus = React.useCallback(() => {
    queueMicrotask(() => {
      dropzoneRef.current?.focus();
    });
  }, []);

  const onCancel = React.useCallback(() => {
    clearError();
    cell.table.stopEditing();
  }, [cell, clearError]);

  const onWrapperKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (isEditing && event.key === " ") {
        event.preventDefault();
        onDropzoneClick();
      }
    },
    [isEditing, onDropzoneClick],
  );

  const lineCount = getLineCount(rowHeight);

  const { visibleItems: visibleFiles, hiddenCount: hiddenFileCount } =
    useBadgeOverflow({
      items: files,
      getLabel: (file) => file.name,
      containerWidth: width,
      lineCount,
      cacheKeyPrefix: "file",
      iconSize: 12,
      maxWidth: 100,
    });

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      {...cellDropProps}
      onCancel={onCancel}
      onKeyDown={onWrapperKeyDown}
      className={cn({
        "ring-1 ring-[color:var(--su-accent,var(--primary))]/80 ring-inset": isDraggingOver,
      })}
    >
      {isEditing ? (
        <CellEditorPopover
          cell={cell}
          open={isEditing}
          readOnly={readOnly}
          containerRef={containerRef}
          className="w-[min(400px,calc(100vw-1rem))]"
          onOpenChange={onOpenChange}
          onOpenFocus={onOpenFocus}
          onEscapeKeyDown={onEscapeKeyDown}
          overlap
        >
          <div className="flex flex-col gap-2 p-3">
            <span id={labelId} className="sr-only">
              File upload
            </span>
            <div
              role="button"
              aria-labelledby={labelId}
              aria-describedby={descriptionId}
              aria-disabled={isPending}
              data-dragging={isDragging ? "" : undefined}
              data-invalid={error ? "" : undefined}
              data-disabled={isPending ? "" : undefined}
              tabIndex={isDragging || isPending ? -1 : 0}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed p-6 transition-colors outline-none hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-dragging:border-[color:var(--su-accent,var(--primary))]/40 data-dragging:bg-muted/50 data-invalid:border-destructive data-disabled:pointer-events-none data-disabled:opacity-50"
              ref={dropzoneRef}
              onClick={onDropzoneClick}
              {...dropzoneDropProps}
              onKeyDown={onDropzoneKeyDown}
            >
              <UploadIcon className="size-8 text-muted-foreground" />
              <div className="text-center text-sm">
                <p className="font-medium">
                  {isDragging ? "Drop files here" : "Drag files here"}
                </p>
                <p className="text-xs text-muted-foreground">
                  or click to browse
                </p>
              </div>
              <p id={descriptionId} className="text-xs text-muted-foreground">
                {maxFileSize
                  ? `Max size: ${formatFileSize(maxFileSize)}${maxFiles ? ` • Max ${maxFiles} files` : ""}`
                  : maxFiles
                    ? `Max ${maxFiles} files`
                    : "Select files to upload"}
              </p>
            </div>
            <input
              type="file"
              aria-labelledby={labelId}
              aria-describedby={descriptionId}
              multiple={multiple}
              accept={accept}
              className="sr-only"
              ref={fileInputRef}
              onChange={onFileInputChange}
            />
            {files.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">
                    {files.length} {files.length === 1 ? "file" : "files"}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      void deleteFiles(cellValue.map((file) => file.id))
                    }
                    disabled={isPending}
                  >
                    Clear all
                  </Button>
                </div>
                <div className="max-h-50 space-y-1 overflow-y-auto">
                  {files.map((file) => {
                    const FileIcon = getFileIcon(file.type);
                    const isFileUploading = uploadingIds.has(file.id);
                    const isFileDeleting = deletingIds.has(file.id);
                    const isFilePending = isFileUploading || isFileDeleting;

                    return (
                      <div
                        key={file.id}
                        data-pending={isFilePending ? "" : undefined}
                        className="flex items-center gap-2 rounded-[8px] border bg-muted/40 px-2 py-1.5 data-pending:opacity-60"
                      >
                        {FileIcon && (
                          <FileIcon className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <div className="flex-1 overflow-hidden">
                          <p className="truncate text-sm">{file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {isFileUploading
                              ? "Uploading..."
                              : isFileDeleting
                                ? "Deleting..."
                                : formatFileSize(file.size)}
                          </p>
                        </div>
                        <Button
                          aria-label={`Remove ${file.name}`}
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => void deleteFiles([file.id])}
                          disabled={isPending}
                          icon={<XIcon />}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </CellEditorPopover>
      ) : null}
      {isDraggingOver ? (
        <div className="flex items-center justify-center gap-2 text-[13px] text-[color:var(--su-accent,var(--primary))]">
          <UploadIcon className="size-4" />
          <span>Drop files here</span>
        </div>
      ) : files.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-1 overflow-hidden">
          {visibleFiles.map((file) => {
            const isUploading = uploadingIds.has(file.id);

            if (isUploading) {
              return (
                <Skeleton
                  key={file.id}
                  className="mt-0.5 mb-px h-4.5 shrink-0 rounded-[5px]"
                  style={{
                    width: `${Math.min(file.name.length * 8 + 30, 100)}px`,
                  }}
                />
              );
            }

            const FileIcon = getFileIcon(file.type);

            return (
              <span
                key={file.id}
                className={cn(DATA_GRID_BADGE_CLASS_NAME, "gap-1")}
              >
                {FileIcon && <FileIcon className="size-3 shrink-0" />}
                <span dir="auto" className="max-w-25 truncate">
                  {file.name}
                </span>
              </span>
            );
          })}
          {hiddenFileCount > 0 && <OverflowBadge count={hiddenFileCount} />}
        </div>
      ) : null}
    </DataGridCell>
  );
}

interface EditorCellProps<
  TData extends RowData,
> extends DataGridCellProps<TData> {
  children?: React.ReactNode;
}

export function EditorCell<TData extends RowData>({
  children,
  ...props
}: EditorCellProps<TData>) {
  const { cell, isEditing, readOnly } = props;
  const meta = cell.column.columnDef.meta;
  const Editor = meta?.editor;
  const value = useCellValue(cell);
  const pendingDraft = isEditing ? cell.table.getEditingDraft() : null;
  const {
    value: draftValue,
    setDraftValue,
    clearDraft,
  } = useCellDraft<unknown>({
    key: value,
    fallback: pendingDraft ? pendingDraft.value : value,
    enabled: isEditing,
  });
  const containerRef = React.useRef<HTMLDivElement>(null);

  const onValueChange = React.useCallback(
    (newValue: unknown) => {
      cell.table.setEditingDraft(newValue);
      setDraftValue(newValue);
    },
    [cell, setDraftValue],
  );

  const onCommit = React.useCallback(() => {
    cell.table.stopEditing();
  }, [cell]);

  const onCancel = React.useCallback(() => {
    cell.table.discardEditingDraft();
    clearDraft();
    cell.table.stopEditing();
  }, [cell, clearDraft]);

  const onEscapeKeyDown = React.useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      onCancel();
    },
    [onCancel],
  );

  return (
    <DataGridCell<TData>
      {...props}
      ref={containerRef}
      onCancel={onCancel}
      onMouseDown={isEditing ? onEditingCellMouseDown : undefined}
    >
      {Editor ? (
        <CellEditorPopover
          cell={cell}
          open={isEditing}
          readOnly={readOnly}
          containerRef={containerRef}
          className="min-w-(--su-anchor-width)"
          onEscapeKeyDown={onEscapeKeyDown}
          onKeyDown={onCellEditorKeyDown}
        >
          <Editor
            value={draftValue}
            pendingChar={isEditing ? getPendingChar(cell) : null}
            onValueChange={onValueChange}
            onCommit={onCommit}
            onCancel={onCancel}
          />
        </CellEditorPopover>
      ) : null}
      {children ?? (
        <span data-slot="data-grid-cell-content" dir="auto">
          {serializeCellValue(value, meta)}
        </span>
      )}
    </DataGridCell>
  );
}

interface CellEditorPopoverProps<TData extends RowData> extends Pick<
  DataGridPopoverProps,
  "children" | "className" | "side" | "onEscapeKeyDown" | "onKeyDown"
> {
  cell: DataGridCellProps<TData>["cell"];
  open: boolean;
  readOnly: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onOpenChange?: (open: boolean) => void;
  onOpenFocus?: () => void;
  overlap?: boolean;
}

function CellEditorPopover<TData extends RowData>({
  cell,
  open,
  readOnly,
  containerRef,
  onOpenChange,
  onOpenFocus,
  overlap,
  className,
  ...props
}: CellEditorPopoverProps<TData>) {
  const onEditorOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (onOpenChange) {
        onOpenChange(nextOpen);
      } else {
        setCellEditing(cell, nextOpen, readOnly);
      }
    },
    [cell, readOnly, onOpenChange],
  );

  const { onPointerDownOutside, onCloseAutoFocus } =
    useCellEditorDismiss(containerRef);

  const onOpenAutoFocus = React.useCallback(
    (event: DataGridPopoverEvent) => {
      event.preventDefault();
      onOpenFocus?.();
    },
    [onOpenFocus],
  );

  return (
    <DataGridPopover
      open={open}
      onOpenChange={onEditorOpenChange}
      aria-label={getColumnLabel(cell.column)}
      sideOffset={overlap ? getOverlapOffset(cell) : 0}
      // An editor laid over its cell keeps square corners, so the cell's focus ring never peeks out of a corner.
      className={cn(CELL_EDITOR_CLASS_NAME, overlap && "rounded-none", className)}
      onOpenAutoFocus={onOpenFocus ? onOpenAutoFocus : undefined}
      onPointerDownOutside={onPointerDownOutside}
      onCloseAutoFocus={onCloseAutoFocus}
      {...props}
    />
  );
}

function noop() {}

function OverflowBadge({ count }: { count: number }) {
  return (
    <span dir="ltr" className={DATA_GRID_OVERFLOW_BADGE_CLASS_NAME}>
      +{count}
    </span>
  );
}

interface UseEditableTextOptions<
  TData extends RowData,
> extends DataGridCellProps<TData> {
  parse?: (text: string) => string | null;
}

function useEditableText<TData extends RowData>({
  cell,
  isEditing,
  readOnly,
  parse = parsePlainText,
}: UseEditableTextOptions<TData>) {
  const initialValue = getTextCellValue(useCellValue(cell));
  const { value, setDraftValue, clearDraft } = useCellDraft({
    key: initialValue,
    fallback: initialValue,
    enabled: isEditing,
  });
  const textRef = React.useRef<HTMLDivElement>(null);
  const prevIsEditingRef = React.useRef(false);

  useIsoLayoutEffect(() => {
    const element = textRef.current;
    if (!isEditing && element && element.textContent !== initialValue) {
      element.textContent = initialValue;
    }
  }, [initialValue, isEditing]);

  React.useEffect(() => {
    const wasEditing = prevIsEditingRef.current;
    prevIsEditingRef.current = isEditing;
    const element = textRef.current;
    if (!element) return;

    if (isEditing && !wasEditing) {
      element.focus();

      if (!element.textContent && value) {
        element.textContent = value;
      }

      const pendingChar = getPendingChar(cell);
      if (pendingChar) {
        replaceEditableText(element, pendingChar);
      } else if (element.textContent) {
        moveCaretToEnd(element);
      }
    } else if (!isEditing && wasEditing) {
      element.scrollLeft = 0;
    }
  }, [cell, isEditing, value]);

  const onSave = React.useCallback(
    (options?: StopEditingOptions) => {
      const value = parse(textRef.current?.textContent ?? "");
      if (!readOnly && value !== parse(initialValue)) {
        cell.setValue(value);
      }
      clearDraft();
      cell.table.stopEditing(options);
    },
    [cell, parse, initialValue, readOnly, clearDraft],
  );

  const onBlur = React.useCallback(() => onSave(), [onSave]);

  const onInput = React.useCallback(
    (event: React.InputEvent<HTMLDivElement>) => {
      setDraftValue(event.currentTarget.textContent ?? "");
    },
    [setDraftValue],
  );

  const onCancel = React.useCallback(() => {
    clearDraft();
    const element = textRef.current;
    if (!element) return;
    // Blurring saves the DOM text, so the typed text is undone first.
    element.textContent = initialValue;
    element.blur();
  }, [initialValue, clearDraft]);

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isEditing) return;
      const edge = getInlineNavigationEdge(event);
      if (!edge) return;
      event.preventDefault();
      event.stopPropagation();
      moveCaretToEdge(event.currentTarget, edge, event.shiftKey);
    },
    [isEditing],
  );

  return {
    value,
    onCommit: onSave,
    onCancel,
    textProps: {
      ref: textRef,
      isEditing,
      label: getColumnLabel(cell.column),
      value,
      onBlur,
      onInput,
      onKeyDown,
    },
  };
}

function parsePlainText(text: string) {
  return text;
}

function parseUrlText(text: string) {
  return text.trim() || null;
}

interface EditableTextProps extends React.ComponentProps<"div"> {
  isEditing: boolean;
  label: string;
  value: string;
}

function EditableText({
  isEditing,
  label,
  value,
  className,
  ...props
}: EditableTextProps) {
  return (
    <div
      role={isEditing ? "textbox" : undefined}
      aria-label={isEditing ? label : undefined}
      data-slot="data-grid-cell-content"
      dir="auto"
      contentEditable={isEditing}
      tabIndex={-1}
      suppressContentEditableWarning
      {...props}
      className={cn(
        "size-full overflow-hidden outline-none",
        {
          "whitespace-nowrap **:inline **:whitespace-nowrap [&_br]:hidden":
            isEditing,
        },
        className,
      )}
    >
      {isEditing ? "" : value}
    </div>
  );
}

interface UseCellDraftOptions<TValue> {
  key: unknown;
  fallback: TValue;
  enabled?: boolean;
}

function useCellDraft<TValue>({
  key,
  fallback,
  enabled = true,
}: UseCellDraftOptions<TValue>) {
  const [draft, setDraft] = React.useState<{
    key: unknown;
    value: TValue;
  } | null>(null);
  const value =
    enabled && draft !== null && draft.key === key ? draft.value : fallback;

  const setDraftValue = React.useCallback(
    (newValue: TValue) => setDraft({ key, value: newValue }),
    [key],
  );

  const clearDraft = React.useCallback(() => setDraft(null), []);

  return { value, setDraftValue, clearDraft };
}

function useCellEditorDismiss(
  containerRef: React.RefObject<HTMLDivElement | null>,
) {
  const onPointerDownOutside = React.useCallback(
    (event: DataGridPopoverEvent) => {
      const container = containerRef.current;
      const target = event.target;
      if (target instanceof Element && contains(container, target)) {
        event.preventDefault();
      }
    },
    [containerRef],
  );

  const onCloseAutoFocus = React.useCallback(
    (event: DataGridPopoverEvent) => {
      event.preventDefault();
      const container = containerRef.current;
      const doc = ownerDocument(container);
      const element = activeElement(doc);
      // Back to the cell only when nothing else took focus: not from a header menu or a control the press went to.
      if (!element || element === doc.body || element.closest("[data-grid-cell-editor]")) {
        container?.focus();
      }
    },
    [containerRef],
  );

  return { onPointerDownOutside, onCloseAutoFocus };
}

function getOverlapOffset<TData extends RowData>(
  cell: DataGridCellProps<TData>["cell"],
) {
  return -cell.table.getRowSize() + CELL_BORDER_WIDTH;
}

function setCellEditing<TData extends RowData>(
  cell: DataGridCellProps<TData>["cell"],
  open: boolean,
  readOnly: boolean,
) {
  if (open && !readOnly) {
    cell.startEditing();
  } else {
    cell.table.stopEditing();
  }
}

function getPendingChar<TData extends RowData>(
  cell: DataGridCellProps<TData>["cell"],
) {
  return cell.table.getEditingCell()?.pendingChar ?? null;
}

function onEditingCellMouseDown(event: React.MouseEvent) {
  if (
    event.target instanceof Element &&
    contains(event.currentTarget, event.target)
  ) {
    event.preventDefault();
  }
}

function onCellEditorKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.key === "Tab" || event.key === "Enter") event.stopPropagation();
}

function getInlineNavigationEdge(
  event: React.KeyboardEvent,
): "start" | "end" | null {
  if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.altKey) return null;
  if (event.key === "Home") return "start";
  if (event.key === "End") return "end";
  if (event.ctrlKey || event.metaKey) return null;
  if (event.key === "PageUp") return "start";
  if (event.key === "PageDown") return "end";
  return null;
}

function getOptionLabel(options: ColumnSelectOption[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

function validateFile(
  file: File,
  maxFileSize: number,
  acceptedTypes: string[] | null,
): string | null {
  if (maxFileSize && file.size > maxFileSize) {
    return `File size exceeds ${formatFileSize(maxFileSize)}`;
  }
  if (acceptedTypes) {
    const fileExtension = `.${file.name.split(".").pop()}`;
    const isAccepted = acceptedTypes.some((type) => {
      if (type.endsWith("/*")) {
        const baseType = type.slice(0, -2);
        return file.type.startsWith(`${baseType}/`);
      }
      if (type.startsWith(".")) {
        return fileExtension.toLowerCase() === type.toLowerCase();
      }
      return file.type === type;
    });
    if (!isAccepted) {
      return "File type not accepted";
    }
  }
  return null;
}

function useFileDropTarget(onDropFiles: (files: File[]) => void) {
  const [isDragActive, setIsDragActive] = React.useState(false);

  const onDragEnter = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.types.includes("Files")) {
      setIsDragActive(true);
    }
  }, []);

  const onDragLeave = React.useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (getIsDragLeaving(event)) setIsDragActive(false);
  }, []);

  const onDrop = React.useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragActive(false);

      const droppedFiles = Array.from(event.dataTransfer.files);
      if (droppedFiles.length > 0) {
        onDropFiles(droppedFiles);
      }
    },
    [onDropFiles],
  );

  return {
    isDragActive,
    dropTargetProps: {
      onDragEnter,
      onDragLeave,
      onDragOver: onFileDragOver,
      onDrop,
    },
  };
}

function getIsDragLeaving(event: React.DragEvent) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.clientX;
  const y = event.clientY;
  return x <= rect.left || x >= rect.right || y <= rect.top || y >= rect.bottom;
}

function onFileDragOver(event: React.DragEvent) {
  event.preventDefault();
  event.stopPropagation();
}

function toastDangerousUrl(table: object) {
  notifyGrid(table, {
    tone: "danger",
    title: "Invalid URL",
    description: "The link uses a blocked protocol (javascript:, data:, vbscript: or file:).",
  });
}
