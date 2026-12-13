"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-row-height-menu.tsx @95bb8b1.

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { AlignVerticalSpaceAroundIcon, ChevronDownIcon, ChevronsDownUpIcon, EqualIcon, MinusIcon } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import type { DataGridFeatures } from "./data-grid-features";
import { useGridScopeRef } from "./data-grid-scope";
import type { RowHeightValue } from "./data-grid-types";

const ROW_HEIGHTS = [
  { label: "Short", value: "short", icon: MinusIcon },
  { label: "Medium", value: "medium", icon: EqualIcon },
  { label: "Tall", value: "tall", icon: AlignVerticalSpaceAroundIcon },
  { label: "Extra tall", value: "extra-tall", icon: ChevronsDownUpIcon },
] as const satisfies readonly { label: string; value: RowHeightValue; icon: typeof MinusIcon }[];

export interface DataGridRowHeightMenuProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  disabled?: boolean;
  className?: string;
}

/** Row height picker (short, medium, tall, extra tall): taller rows wrap long text over more lines. */
export function DataGridRowHeightMenu<TData extends RowData>({ table, disabled, className }: DataGridRowHeightMenuProps<TData>) {
  const scopeRef = useGridScopeRef(table);
  return (
    <Subscribe source={table.atoms.rowHeight}>
      {(rowHeight) => {
        const current = ROW_HEIGHTS.find((option) => option.value === rowHeight) ?? ROW_HEIGHTS[0];
        const Icon = current.icon;
        return (
          <Menu
            aria-label="Row height"
            role="listbox"
            items={ROW_HEIGHTS.map(({ label, value, icon: ItemIcon }) => ({
              id: value,
              label,
              kind: "radio" as const,
              checked: value === rowHeight,
              icon: <ItemIcon className="size-4" />,
            }))}
            onSelect={(item) => table.setRowHeight(item.id as RowHeightValue)}
            trigger={
              <Button ref={scopeRef} variant="secondary" size="sm" disabled={disabled} aria-label={`Row height: ${current.label}`} icon={<Icon />} iconRight={<ChevronDownIcon className="text-muted-foreground" />} className={className}>
                {current.label}
              </Button>
            }
          />
        );
      }}
    </Subscribe>
  );
}
