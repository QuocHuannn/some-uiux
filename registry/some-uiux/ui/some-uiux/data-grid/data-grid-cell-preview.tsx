"use client";
/** @registry part-of="data-grid" */
import type {
  Cell,
  ColumnPinningPosition,
  RowData,
} from "@tanstack/react-table";

// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-cell-preview.tsx @ce1f2da.

import { cn } from "@/lib/some-uiux/utils";
import * as React from "react";

import type { DataGridFeatures } from "./data-grid-features";
import type { RowHeightValue } from "./data-grid-types";
import type { CellFormat } from "./data-grid-utils";

import { getBadgeOverflow } from "./use-badge-overflow";
import {
  CELL_TINTS,
  formatDateForDisplay,
  formatNumberForDisplay,
  getBooleanCellValue,
  getCellLayoutStyle,
  getSelectionEdgeClassName,
  getDateCellValue,
  getFileIcon,
  getFilesCellValue,
  getLineCount,
  getNumberCellValue,
  getOptionCellValue,
  getOptionsCellValue,
  getTextCellValue,
  getUrlHref,
  parseLocalDate,
} from "./data-grid-utils";
import { useCellFormat, useCellValue } from "./data-grid-cell";
import { CheckIcon } from "lucide-react";

/** Same look as the kit Badge (neutral soft / outline, small), drawn as plain spans so thousands of cells stay cheap. */
export const DATA_GRID_BADGE_CLASS_NAME =
  "mt-0.5 mb-px inline-flex h-4.5 max-w-full items-center rounded-[5px] bg-muted px-1.5 text-[11.5px] font-medium text-foreground/80";
export const DATA_GRID_OVERFLOW_BADGE_CLASS_NAME =
  "mt-0.5 mb-px inline-flex h-4.5 items-center rounded-[5px] border px-1.5 text-[11.5px] font-medium text-muted-foreground";
const BADGE_CLASS_NAME = DATA_GRID_BADGE_CLASS_NAME;
const OVERFLOW_BADGE_CLASS_NAME = DATA_GRID_OVERFLOW_BADGE_CLASS_NAME;
const BADGE_LIST_CLASS_NAME =
  "flex flex-wrap content-start items-center gap-x-1 overflow-hidden";

const LINE_CLAMP_CLASS_NAMES: Record<RowHeightValue, string> = {
  short: "block truncate",
  medium: "line-clamp-2",
  tall: "line-clamp-3",
  "extra-tall": "line-clamp-4",
};

interface DataGridCellPreviewProps<TData extends RowData> {
  cell: Cell<DataGridFeatures, TData>;
  columnIndex: number;
  width: number;
  rowHeight: RowHeightValue;
  isSelected: boolean;
  selectionEdges?: string;
  isSearchMatch: boolean;
  isActiveSearchMatch: boolean;
  readOnly: boolean;
  pinned: ColumnPinningPosition;
  pinnedOffset: number;
  grow: boolean;
  showStartBorder: boolean;
  showEndBorder: boolean;
}

export function DataGridCellPreview<TData extends RowData>({
  cell,
  columnIndex,
  width,
  rowHeight,
  isSelected,
  selectionEdges,
  isSearchMatch,
  isActiveSearchMatch,
  readOnly,
  pinned,
  pinnedOffset,
  grow,
  showStartBorder,
  showEndBorder,
}: DataGridCellPreviewProps<TData>) {
  const value = useCellValue(cell);
  const cellFormat = useCellFormat(cell.table);
  const { className, content } = getPreviewContent({
    cell,
    value,
    cellFormat,
    width,
    rowHeight,
  });
  const columnId = cell.column.id;
  const isTinted = isSelected || isSearchMatch || isActiveSearchMatch;

  return (
    <div
      role="gridcell"
      aria-colindex={columnIndex + 1}
      aria-selected={isSelected}
      aria-readonly={readOnly || undefined}
      data-slot="data-grid-cell"
      data-preview=""
      data-pinned={pinned || undefined}
      data-row-id={cell.row.id}
      data-column-id={columnId}
      className={cn(
        "h-full cursor-default px-2 pt-1.75 pb-2 text-start text-[13px]",
        className,
        getSelectionEdgeClassName(selectionEdges),
        {
          grow,
          "border-s": showStartBorder,
          "border-e": showEndBorder,
          "bg-background": !isTinted,
          [CELL_TINTS.tinted]: isTinted,
          [CELL_TINTS.selected]: isSelected,
          [CELL_TINTS.activeSearchMatch]: isActiveSearchMatch && !isSelected,
          [CELL_TINTS.searchMatch]:
            isSearchMatch && !isActiveSearchMatch && !isSelected,
          [CELL_TINTS.darkActiveSearchMatch]: isActiveSearchMatch,
          [CELL_TINTS.darkSearchMatch]: isSearchMatch && !isActiveSearchMatch,
        },
      )}
      style={getCellLayoutStyle({ width, pinned, pinnedOffset })}
    >
      {content}
    </div>
  );
}

function getPreviewContent<TData extends RowData>({
  cell,
  value,
  cellFormat,
  width,
  rowHeight,
}: Pick<DataGridCellPreviewProps<TData>, "cell" | "width" | "rowHeight"> & {
  value: unknown;
  cellFormat: CellFormat;
}): {
  className?: string;
  content: React.ReactNode;
} {
  const meta = cell.column.columnDef.meta;
  const lineClampClassName = cn(
    "w-fit max-w-full wrap-anywhere",
    LINE_CLAMP_CLASS_NAMES[rowHeight],
  );

  switch (meta?.variant) {
    case "boolean": {
      const isChecked = getBooleanCellValue(value);

      if (meta.control === "switch") {
        return {
          className: "flex justify-center pt-2.5",
          content: (
            <span
              data-checked={isChecked ? "" : undefined}
              data-unchecked={isChecked ? undefined : ""}
              className="group inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 data-checked:bg-[color:var(--su-accent,var(--primary))] data-unchecked:bg-[color-mix(in_srgb,var(--foreground)_16%,transparent)]"
            >
              <span className="block size-3 rounded-full bg-white shadow-sm group-data-checked:translate-x-3 rtl:group-data-checked:-translate-x-3" />
            </span>
          ),
        };
      }

      return {
        className: "flex justify-center pt-2.5",
        content: (
          <span
            data-checked={isChecked ? "" : undefined}
            className="flex size-4 shrink-0 items-center justify-center rounded-[5px] bg-card text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)] data-checked:bg-[color:var(--su-accent,var(--primary))] data-checked:shadow-[0_0_0_1px_var(--su-accent,var(--primary))] [&>svg]:size-3"
          >
            {isChecked ? (
              <CheckIcon strokeWidth={3} />
            ) : null}
          </span>
        ),
      };
    }
    case "select": {
      const selectedValue = getOptionCellValue(value);
      const label =
        meta.options.find((option) => option.value === selectedValue)?.label ??
        selectedValue;

      return {
        content: label ? (
          <span
            dir="auto"
            className={cn(
              BADGE_CLASS_NAME,
              "h-auto whitespace-pre-wrap",
              lineClampClassName,
            )}
          >
            {label}
          </span>
        ) : null,
      };
    }
    case "multi-select": {
      const values = getOptionsCellValue(value);
      if (values.length === 0) return { content: null };

      const labels = values.map(
        (item) =>
          meta.options.find((option) => option.value === item)?.label ?? item,
      );
      const { visibleItems, hiddenCount } = getBadgeOverflow({
        items: labels,
        getLabel: (label) => label,
        containerWidth: width,
        lineCount: getLineCount(rowHeight),
      });

      return {
        className: BADGE_LIST_CLASS_NAME,
        content: (
          <>
            {visibleItems.map((label, index) => (
              <span
                key={values[index]}
                className={cn(
                  BADGE_CLASS_NAME,
                  "max-w-full",
                  hiddenCount > 0 &&
                    index === visibleItems.length - 1 &&
                    "max-w-[calc(100%-2.75rem)]",
                )}
              >
                <span dir="auto" className="truncate">
                  {label}
                </span>
              </span>
            ))}
            {hiddenCount > 0 && (
              <span dir="ltr" className={OVERFLOW_BADGE_CLASS_NAME}>
                +{hiddenCount}
              </span>
            )}
          </>
        ),
      };
    }
    case "file": {
      const files = getFilesCellValue(value);
      if (files.length === 0) return { content: null };

      const { visibleItems, hiddenCount } = getBadgeOverflow({
        items: files,
        getLabel: (file) => file.name,
        containerWidth: width,
        lineCount: getLineCount(rowHeight),
        cacheKeyPrefix: "file",
        iconSize: 12,
        maxWidth: 100,
      });

      return {
        className: BADGE_LIST_CLASS_NAME,
        content: (
          <>
            {visibleItems.map((file) => {
              const FileIcon = getFileIcon(file.type);
              return (
                <span key={file.id} className={cn(BADGE_CLASS_NAME, "gap-1")}>
                  {FileIcon && <FileIcon className="size-3 shrink-0" />}
                  <span dir="auto" className="max-w-25 truncate">
                    {file.name}
                  </span>
                </span>
              );
            })}
            {hiddenCount > 0 && (
              <span dir="ltr" className={OVERFLOW_BADGE_CLASS_NAME}>
                +{hiddenCount}
              </span>
            )}
          </>
        ),
      };
    }
    case "date": {
      const date = getDateCellValue(value);
      return {
        content: (
          <div
            dir="auto"
            data-invalid={date && !parseLocalDate(date) ? "" : undefined}
            className={cn(lineClampClassName, "data-invalid:text-destructive")}
          >
            {formatDateForDisplay(value, cellFormat)}
          </div>
        ),
      };
    }
    case "url": {
      const url = getTextCellValue(value);
      if (!url) return { content: null };

      return {
        content: (
          <div
            dir="auto"
            className={cn("size-full overflow-hidden", lineClampClassName)}
          >
            <span
              data-invalid={getUrlHref(url) ? undefined : ""}
              className="truncate text-primary underline decoration-primary/30 underline-offset-2 data-invalid:text-destructive data-invalid:decoration-destructive/50"
            >
              {url}
            </span>
          </div>
        ),
      };
    }
    case "number": {
      const number = getNumberCellValue(value);
      return {
        content: (
          <div dir="auto" className={cn(lineClampClassName, "tabular-nums")}>
            {number === null
              ? ""
              : formatNumberForDisplay(number, meta.format, cellFormat.locale)}
          </div>
        ),
      };
    }
    default:
      return {
        content: (
          <div dir="auto" className={lineClampClassName}>
            {getTextCellValue(value)}
          </div>
        ),
      };
  }
}
