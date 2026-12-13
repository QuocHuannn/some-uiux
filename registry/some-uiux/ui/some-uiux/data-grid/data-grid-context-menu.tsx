"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-context-menu.tsx @95bb8b1.

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { CopyIcon, EraserIcon, ScissorsIcon, Trash2Icon } from "lucide-react";
import { memo, type RefObject } from "react";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import type { DataGridFeatures } from "./data-grid-features";
import { platform } from "./data-grid-dom";
import { notifyGrid } from "./data-grid-notify";
import type { ContextMenuState } from "./data-grid-types";

interface DataGridContextMenuProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  dataGridRef: RefObject<HTMLDivElement | null>;
}

/** The right-click (Shift+F10, long press) menu of the selected cells: copy, cut, clear, delete rows. */
export function DataGridContextMenu<TData extends RowData>(props: DataGridContextMenuProps<TData>) {
  return <Subscribe source={props.table.atoms.contextMenu}>{(contextMenu) => (contextMenu.open ? <ContextMenu {...props} contextMenu={contextMenu} /> : null)}</Subscribe>;
}

interface ContextMenuProps<TData extends RowData> extends DataGridContextMenuProps<TData> {
  contextMenu: ContextMenuState;
}

const ContextMenu = memo(ContextMenuImpl, (prev, next) => {
  if (prev.contextMenu.open !== next.contextMenu.open) return false;
  if (!next.contextMenu.open) return true;
  return prev.contextMenu.x === next.contextMenu.x && prev.contextMenu.y === next.contextMenu.y;
}) as typeof ContextMenuImpl;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function ContextMenuImpl<TData extends RowData>({ table, dataGridRef, contextMenu }: ContextMenuProps<TData>) {
  const canEditCells = table.getCanEditSelectedCells();
  const canDeleteRows = table.getCanDeleteRows();

  /** The menu hands focus back to its (invisible) anchor; move it on to the focused cell. */
  const restoreFocus = () => {
    requestAnimationFrame(() => {
      const focusedCell = table.getFocusedCell();
      if (focusedCell && table.options.onCellFocus) {
        table.options.onCellFocus({ rowId: focusedCell.row.id, columnId: focusedCell.column.id });
        return;
      }
      dataGridRef.current?.focus();
    });
  };

  // Only drawn after a right-click, so reading the platform here cannot differ from the server render.
  const mod = platform.isMac ? "⌘" : "Ctrl+";
  const edit: MenuItem[] = [
    { id: "copy", label: "Copy", icon: <CopyIcon />, shortcut: `${mod}C` },
    { id: "cut", label: "Cut", icon: <ScissorsIcon />, shortcut: `${mod}X`, disabled: !canEditCells },
    { id: "clear", label: "Clear", icon: <EraserIcon />, shortcut: "Del", disabled: !canEditCells },
  ];
  const items: MenuSection[] = [{ id: "edit", items: edit }];
  if (canDeleteRows) items.push({ id: "rows", items: [{ id: "delete", label: "Delete rows", icon: <Trash2Icon />, danger: true }] });

  const onSelect = (item: MenuItem) => {
    if (item.id === "copy") void table.copySelectedCells();
    else if (item.id === "cut") void table.cutSelectedCells();
    else if (item.id === "clear") {
      const cleared = table.clearCells(table.getSelectedCells());
      if (cleared > 0) notifyGrid(table, { tone: "success", title: `${plural(cleared, "cell")} cleared` });
    } else if (item.id === "delete") {
      const rowIds = new Set(table.getSelectedCells().map((cell) => cell.rowId));
      if (rowIds.size === 0) return;
      table.deleteRows([...rowIds]);
      notifyGrid(table, { tone: "success", title: `${plural(rowIds.size, "row")} deleted` });
    }
  };

  return (
    <Menu
      aria-label="Cell actions"
      open={contextMenu.open}
      onOpenChange={(open) => {
        if (open) return;
        table.closeContextMenu();
        restoreFocus();
      }}
      width={200}
      items={items}
      onSelect={onSelect}
      trigger={<span aria-hidden="true" tabIndex={-1} className="pointer-events-none fixed size-px opacity-0" style={{ left: contextMenu.x, top: contextMenu.y }} />}
    />
  );
}
