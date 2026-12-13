"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-view-menu.tsx @95bb8b1.

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { Settings2Icon } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import type { DataGridFeatures } from "./data-grid-features";
import { useGridScopeRef } from "./data-grid-scope";

export interface DataGridViewMenuProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  disabled?: boolean;
  className?: string;
}

/** Column visibility: one checkbox row per hideable column; the menu stays open while you toggle. Type to jump to a column. */
export function DataGridViewMenu<TData extends RowData>({ table, disabled, className }: DataGridViewMenuProps<TData>) {
  const scopeRef = useGridScopeRef(table);
  const columns = useMemo(
    () => table.getAllColumns().filter((column) => typeof column.accessorFn !== "undefined" && column.getCanHide()),
    [table],
  );

  return (
    <Subscribe source={table.atoms.columnVisibility}>
      {(columnVisibility) => (
        <Menu
          aria-label="Toggle columns"
          align="end"
          items={columns.map((column) => ({
            id: column.id,
            label: column.columnDef.meta?.label ?? column.id,
            kind: "checkbox" as const,
            keepOpen: true,
            checked: columnVisibility[column.id] !== false,
          }))}
          onSelect={(item) => table.getColumn(item.id)?.toggleVisibility()}
          trigger={
            <Button ref={scopeRef} variant="secondary" size="sm" disabled={disabled} icon={<Settings2Icon className="text-muted-foreground" />} className={className}>
              View
            </Button>
          }
        />
      )}
    </Subscribe>
  );
}
