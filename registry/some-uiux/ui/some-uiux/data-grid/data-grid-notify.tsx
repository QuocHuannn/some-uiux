"use client";
/** @registry part-of="data-grid" */
// Original some-uiux design: routes grid notices (copy, paste, undo, errors) to the kit toast, scoped to one grid.

import { useEffect } from "react";
import { ToastProvider, useToast, type ToastTone } from "@/components/ui/some-uiux/toast";

export interface DataGridNotice {
  tone: ToastTone;
  title: string;
  description?: string;
  /** The grid already announced this through its own live region: hide the toast text from screen readers. */
  silent?: boolean;
}

type Listener = (notice: DataGridNotice) => void;
const listeners = new WeakMap<object, Set<Listener>>();

/**
 * The hook's table, a cell's `cell.table` and the React wrapper are different objects that share one `atoms` store,
 * so notices are keyed by that store.
 */
export function gridKey(table: object): object {
  return "atoms" in table && typeof table.atoms === "object" && table.atoms !== null ? table.atoms : table;
}

/** Show a notice for the grid that owns `table`. */
export function notifyGrid(table: object | null | undefined, notice: DataGridNotice) {
  if (!table) return;
  listeners.get(gridKey(table))?.forEach((listener) => listener(notice));
}

function NoticeBridge({ table }: { table: object }) {
  const toast = useToast();
  useEffect(() => {
    const key = gridKey(table);
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    const listener: Listener = ({ tone, title, description, silent }) =>
      toast({ tone, title: silent ? <span aria-hidden="true">{title}</span> : title, description, duration: 3000 });
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }, [table, toast]);
  return null;
}

/** Mounted once by DataGrid: its own toast stack for this grid's notices. */
export function DataGridNotices({ table }: { table: object }) {
  return (
    <ToastProvider>
      <NoticeBridge table={table} />
    </ToastProvider>
  );
}
