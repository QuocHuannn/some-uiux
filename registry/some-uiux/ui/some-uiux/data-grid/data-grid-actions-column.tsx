"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-actions-column.tsx @95bb8b1.

import type { CellContext, ColumnDef, Row, RowData } from "@tanstack/react-table";
import { EllipsisIcon } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import type { DataGridFeatures } from "./data-grid-features";

export type DataGridActionsContext<TData extends RowData> = Pick<CellContext<DataGridFeatures, TData>, "row" | "table">;

export interface GetDataGridActionsColumnOptions<TData extends RowData> extends Omit<Partial<ColumnDef<DataGridFeatures, TData>>, "id" | "header" | "cell"> {
  /** The row's menu rows (Menu items or sections). */
  actions: (context: DataGridActionsContext<TData>) => MenuItem[] | MenuSection[];
  /** A menu row was picked. */
  onAction: (item: MenuItem, context: DataGridActionsContext<TData>) => void;
  getAriaLabel?: (row: Row<DataGridFeatures, TData>) => string;
}

/** A trailing column with a ⋯ menu per row. */
export function getDataGridActionsColumn<TData extends RowData>({
  actions,
  onAction,
  getAriaLabel = (row) => `Actions for row ${row.getDisplayIndex() + 1}`,
  size = 56,
  minSize = size,
  enableHiding = false,
  enableResizing = false,
  enableSorting = false,
  ...props
}: GetDataGridActionsColumnOptions<TData>): ColumnDef<DataGridFeatures, TData> {
  return {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => (
      <div className="-mx-3 flex justify-center">
        <Menu
          aria-label={getAriaLabel(row)}
          align="end"
          items={actions({ row, table })}
          onSelect={(item) => onAction(item, { row, table })}
          trigger={
            <Button
              aria-label={getAriaLabel(row)}
              variant="ghost"
              size="xs"
              tabIndex={-1}
              className="size-6 px-0 text-muted-foreground transition-none aria-expanded:bg-muted"
              icon={<EllipsisIcon />}
            />
          }
        />
      </div>
    ),
    size,
    minSize,
    enableHiding,
    enableResizing,
    enableSorting,
    ...props,
  };
}
