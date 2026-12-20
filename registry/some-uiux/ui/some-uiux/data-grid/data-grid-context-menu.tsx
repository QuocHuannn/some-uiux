"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-context-menu.tsx @6254143.

import { type ReactTable, type RowData, Subscribe } from "@tanstack/react-table";
import { ClipboardPasteIcon, CopyIcon, EraserIcon, ScissorsIcon, Trash2Icon } from "lucide-react";
import { memo, type RefObject, useEffect } from "react";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import type { DataGridFeatures } from "./data-grid-features";
import { platform } from "./data-grid-dom";
import { notifyGrid } from "./data-grid-notify";
import type { ContextMenuBuiltInItem, ContextMenuCustomItem, ContextMenuCustomItems, ContextMenuState } from "./data-grid-types";
import { getIsDataColumn } from "./data-grid-utils";

export interface DataGridContextMenuProps<TData extends RowData = RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
  dataGridRef: RefObject<HTMLDivElement | null>;
  /** App rows for the menu. Gets the IDs of the rows in the selection, in grid order; return `undefined` to add nothing. */
  contextMenuItems?: (rowIds: string[]) => ContextMenuCustomItems | undefined;
  /** Built-in rows to hide. Their keyboard shortcuts keep working. */
  contextMenuHiddenItems?: ContextMenuBuiltInItem[];
}

const NO_HIDDEN_ITEMS: ContextMenuBuiltInItem[] = [];

/** The right-click (Shift+F10, long press) menu of the selected cells: copy, cut, paste, clear, delete rows, plus app rows. */
export function DataGridContextMenu<TData extends RowData>(props: DataGridContextMenuProps<TData>) {
  return <Subscribe source={props.table.atoms.contextMenu}>{(contextMenu) => (contextMenu.open ? <ContextMenu {...props} contextMenu={contextMenu} /> : null)}</Subscribe>;
}

interface ContextMenuProps<TData extends RowData> extends DataGridContextMenuProps<TData> {
  contextMenu: ContextMenuState;
}

const ContextMenu = memo(ContextMenuImpl, (prev, next) => {
  if (prev.contextMenu.open !== next.contextMenu.open) return false;
  if (!next.contextMenu.open) return true;
  return (
    prev.contextMenu.x === next.contextMenu.x &&
    prev.contextMenu.y === next.contextMenu.y &&
    prev.contextMenuItems === next.contextMenuItems &&
    prev.contextMenuHiddenItems === next.contextMenuHiddenItems
  );
}) as typeof ContextMenuImpl;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function toMenuItems(group: "start" | "end", items: ContextMenuCustomItem[] | undefined, handlers: Map<string, () => void>): MenuItem[] {
  if (!items) return [];
  return items.map((item) => {
    // App rows get ids of their own so they never collide with the built-in ones.
    const id = `${group}:${item.id}`;
    handlers.set(id, item.onSelect);
    return { id, label: item.label, description: item.description, icon: item.icon, shortcut: item.shortcut, disabled: item.disabled, danger: item.danger };
  });
}

function ContextMenuImpl<TData extends RowData>({ table, dataGridRef, contextMenuItems, contextMenuHiddenItems = NO_HIDDEN_ITEMS, contextMenu }: ContextMenuProps<TData>) {
  const canEditCells = table.getCanEditSelectedCells();
  const focusedColumn = table.getFocusedCell()?.column;
  const canPasteHere = !!focusedColumn && getIsDataColumn(focusedColumn);

  const isShown = (item: ContextMenuBuiltInItem) => !contextMenuHiddenItems.includes(item);
  const showCut = isShown("cut") && table.getCanCut();
  const showPaste = isShown("paste") && table.getCanPaste();
  const showDeleteRows = isShown("deleteRows") && table.getCanDeleteRows();

  const rowIds = contextMenuItems ? table.getCellSelectionRowIds() : [];
  const customItems = rowIds.length > 0 ? contextMenuItems?.(rowIds) : undefined;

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
  const cells: MenuItem[] = [];
  if (isShown("copy")) cells.push({ id: "copy", label: "Copy", icon: <CopyIcon />, shortcut: `${mod}C` });
  if (showCut) cells.push({ id: "cut", label: "Cut", icon: <ScissorsIcon />, shortcut: `${mod}X`, disabled: !canEditCells });
  if (showPaste) cells.push({ id: "paste", label: "Paste", icon: <ClipboardPasteIcon />, shortcut: `${mod}V`, disabled: !canPasteHere });
  if (isShown("clear")) cells.push({ id: "clear", label: "Clear", icon: <EraserIcon />, shortcut: "Del", disabled: !canEditCells });

  const handlers = new Map<string, () => void>();
  const sections: MenuSection[] = [
    { id: "start", items: toMenuItems("start", customItems?.start, handlers) },
    { id: "cells", items: cells },
    { id: "rows", items: showDeleteRows ? [{ id: "delete", label: "Delete rows", icon: <Trash2Icon />, danger: true }] : [] },
    { id: "end", items: toMenuItems("end", customItems?.end, handlers) },
  ].filter((section) => section.items.length > 0);
  if (sections[0] && customItems?.label) sections[0] = { ...sections[0], label: customItems.label };

  const isEmpty = sections.length === 0;
  useEffect(() => {
    if (isEmpty) table.closeContextMenu();
  }, [table, isEmpty]);
  if (isEmpty) return null;

  const onSelect = (item: MenuItem) => {
    const custom = handlers.get(item.id);
    if (custom) custom();
    else if (item.id === "copy") void table.copySelectedCells();
    else if (item.id === "cut") void table.cutSelectedCells();
    else if (item.id === "paste") void table.pasteCells();
    else if (item.id === "clear") {
      const cleared = table.clearCells(table.getSelectedCells());
      if (cleared > 0) notifyGrid(table, { tone: "success", title: `${plural(cleared, "cell")} cleared` });
    } else if (item.id === "delete") {
      const ids = new Set(table.getSelectedCells().map((cell) => cell.rowId));
      if (ids.size === 0) return;
      table.deleteRows([...ids]);
      notifyGrid(table, { tone: "success", title: `${plural(ids.size, "row")} deleted` });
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
      width={sections.some((section) => section.id === "start" || section.id === "end") ? undefined : 200}
      items={sections}
      onSelect={onSelect}
      trigger={<span aria-hidden="true" tabIndex={-1} className="pointer-events-none fixed size-px opacity-0" style={{ left: contextMenu.x, top: contextMenu.y }} />}
    />
  );
}
