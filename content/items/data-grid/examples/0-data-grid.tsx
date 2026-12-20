"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { CopyIcon, KeyboardIcon, Redo2Icon, Trash2Icon, Undo2Icon } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { DataGrid } from "@/components/ui/some-uiux/data-grid/data-grid";
import { getDataGridActionsColumn } from "@/components/ui/some-uiux/data-grid/data-grid-actions-column";
import type { DataGridFeatures } from "@/components/ui/some-uiux/data-grid/data-grid-features";
import { getFilterFn } from "@/components/ui/some-uiux/data-grid/data-grid-filters";
import { DataGridFilterMenu } from "@/components/ui/some-uiux/data-grid/data-grid-filter-menu";
import { DataGridKeyboardShortcuts } from "@/components/ui/some-uiux/data-grid/data-grid-keyboard-shortcuts";
import { DataGridRowHeightMenu } from "@/components/ui/some-uiux/data-grid/data-grid-row-height-menu";
import { getDataGridSelectColumn } from "@/components/ui/some-uiux/data-grid/data-grid-select-column";
import { DataGridSortMenu } from "@/components/ui/some-uiux/data-grid/data-grid-sort-menu";
import { DataGridViewMenu } from "@/components/ui/some-uiux/data-grid/data-grid-view-menu";
import { useDataGrid } from "@/components/ui/some-uiux/data-grid/use-data-grid";
import { ExamplePanel } from "@/components/docs/example-kit";
import { EVAL_CASES, MODELS, SPLITS, TAGS, type EvalCase } from "../demo";

export const title = "Eval cases";

const col = createColumnHelper<DataGridFeatures, EvalCase>();
const toOptions = (list: readonly string[]) => list.map((value) => ({ value, label: value }));

let nextId = 1;

export default function DataGridExample() {
  const [data, setData] = useState<EvalCase[]>(EVAL_CASES);
  const [readOnly, setReadOnly] = useState(false);
  const [rtl, setRtl] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const undoRef = useRef<HTMLButtonElement>(null);
  const redoRef = useRef<HTMLButtonElement>(null);
  const filterFn = useMemo(() => getFilterFn<EvalCase>(), []);

  const columns = useMemo(
    () =>
      col.columns([
        getDataGridSelectColumn<EvalCase>({ enableRowMarkers: true }),
        col.accessor("prompt", { id: "prompt", header: "Prompt", size: 240, minSize: 180, filterFn, meta: { label: "Prompt", variant: "text" } }),
        col.accessor("expected", { id: "expected", header: "Expected", size: 260, minSize: 160, filterFn, meta: { label: "Expected", variant: "long-text" } }),
        col.accessor("model", { id: "model", header: "Model", size: 160, minSize: 120, filterFn, meta: { label: "Model", variant: "select", options: toOptions(MODELS) } }),
        col.accessor("split", { id: "split", header: "Split", size: 120, minSize: 100, filterFn, meta: { label: "Split", variant: "select", options: toOptions(SPLITS) } }),
        col.accessor("tags", { id: "tags", header: "Tags", size: 220, minSize: 140, filterFn, meta: { label: "Tags", variant: "multi-select", options: toOptions(TAGS) } }),
        col.accessor("score", { id: "score", header: "Score", size: 110, minSize: 90, filterFn, meta: { label: "Score", variant: "number", min: 0, max: 1, step: 0.01, format: { minimumFractionDigits: 2, maximumFractionDigits: 2 } } }),
        col.accessor("tokens", { id: "tokens", header: "Tokens", size: 120, minSize: 100, filterFn, meta: { label: "Tokens", variant: "number", min: 0, step: 1 } }),
        col.accessor("costUsd", {
          id: "costUsd",
          header: "Cost",
          size: 120,
          minSize: 90,
          filterFn,
          meta: { label: "Cost", variant: "number", min: 0, step: 0.0001, format: { style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4 } },
        }),
        col.accessor("passed", { id: "passed", header: "Passed", size: 120, minSize: 100, filterFn, meta: { label: "Passed", variant: "boolean" } }),
        col.accessor("reviewed", { id: "reviewed", header: "Reviewed", size: 136, minSize: 110, filterFn, meta: { label: "Reviewed", variant: "boolean", control: "switch" } }),
        col.accessor("created", { id: "created", header: "Created", size: 140, minSize: 120, filterFn, meta: { label: "Created", variant: "date" } }),
        col.accessor("trace", { id: "trace", header: "Trace", size: 260, minSize: 160, filterFn, meta: { label: "Trace", variant: "url" } }),
        col.accessor("files", {
          id: "files",
          header: "Files",
          size: 220,
          minSize: 140,
          enableColumnFilter: false,
          meta: { label: "Files", variant: "file", maxFiles: 5, maxFileSize: 5 * 1024 * 1024, accept: "image/*,.pdf,.json,.jsonl,.csv,.txt", multiple: true },
        }),
        getDataGridActionsColumn<EvalCase>({
          actions: () => [
            { id: "duplicate", label: "Duplicate", icon: <CopyIcon /> },
            { id: "delete", label: "Delete", icon: <Trash2Icon />, danger: true },
          ],
          onAction: (item, { row, table }) => {
            if (item.id === "delete") table.deleteRows([row.id]);
            else table.addRows([{ ...row.original, id: `case_new_${nextId++}` }], { afterRowId: row.id });
          },
        }),
      ]),
    [filterFn],
  );

  const createRow = useCallback(
    (): EvalCase => ({
      id: `case_new_${nextId++}`,
      prompt: "",
      expected: "",
      model: MODELS[0],
      split: "test",
      tags: [],
      score: null,
      tokens: null,
      costUsd: null,
      passed: false,
      reviewed: false,
      created: "2026-03-16",
      trace: "",
      files: [],
    }),
    [],
  );

  const { table, ...gridProps } = useDataGrid({
    data,
    columns,
    getRowId: (row) => row.id,
    onDataChange: setData,
    createRow,
    readOnly,
    dir: rtl ? "rtl" : "ltr",
    enableRowDeletion: true,
    enableSearch: true,
    enablePaste: true,
    enableColumnSelection: true,
    initialState: { columnPinning: { start: ["select"], end: ["actions"] } },
  });

  // The button that just emptied its stack disables under focus; hand focus to its twin, which that press enabled
  // (after the next paint, once the twin is no longer disabled).
  const step = (which: "undo" | "redo") => {
    if (which === "undo") table.undo();
    else table.redo();
    const spent = which === "undo" ? !table.getCanUndo() : !table.getCanRedo();
    if (spent) requestAnimationFrame(() => (which === "undo" ? redoRef : undoRef).current?.focus());
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-3" dir={rtl ? "rtl" : "ltr"}>
      <div role="toolbar" aria-label="Grid tools" className="flex flex-wrap items-center gap-1.5">
        <DataGridFilterMenu table={table} />
        <DataGridSortMenu table={table} />
        <DataGridRowHeightMenu table={table} />
        <DataGridViewMenu table={table} />
        <span className="ms-auto flex items-center gap-1">
          <table.Subscribe selector={(state) => state.undoRedo}>
            {() => (
              <>
                <Button ref={undoRef} variant="ghost" size="sm" aria-label="Undo" disabled={!table.getCanUndo()} onClick={() => step("undo")} icon={<Undo2Icon />} />
                <Button ref={redoRef} variant="ghost" size="sm" aria-label="Redo" disabled={!table.getCanRedo()} onClick={() => step("redo")} icon={<Redo2Icon />} />
              </>
            )}
          </table.Subscribe>
          <Button variant="ghost" size="sm" aria-label="Keyboard shortcuts" onClick={() => setShortcutsOpen(true)} icon={<KeyboardIcon />} />
        </span>
      </div>
      <DataGridKeyboardShortcuts table={table} open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <DataGrid
        {...gridProps}
        table={table}
        height={480}
        aria-label="Eval cases"
        actionBar={<SelectionBar table={table} />}
      />
      <p className="text-[12.5px] text-muted-foreground tabular-nums">{data.length} cases · edits stay in this page</p>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle variant="outline" size="sm" pressed={readOnly} onPressedChange={setReadOnly}>
            Read-only
          </Toggle>
          <Toggle variant="outline" size="sm" pressed={rtl} onPressedChange={setRtl}>
            Right to left
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => setData(EVAL_CASES)}>
            Reset data
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}

function SelectionBar({ table }: { table: ReturnType<typeof useDataGrid<EvalCase>>["table"] }) {
  return (
    <table.Subscribe selector={(state) => ({ rows: state.rowSelection, cells: state.cellSelection })}>
      {() => {
        const rowIds = table.getHasRowSelection()
          ? table.getRowModel().rows.filter((row) => row.getIsSelected()).map((row) => row.id)
          : [...new Set(table.getSelectedCells().map((cell) => cell.rowId))];
        return (
          <div role="toolbar" aria-label="Selection actions" className="mt-2 flex items-center gap-2 self-start rounded-xl border bg-popover px-3 py-1.5 text-[12.5px] shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)]">
            <span className="tabular-nums">
              {rowIds.length} row{rowIds.length === 1 ? "" : "s"} selected
            </span>
            <Button variant="ghost" size="xs" disabled={table.getIsReadOnly()} onClick={() => table.deleteRows(rowIds)} icon={<Trash2Icon />}>
              Delete
            </Button>
            <Button variant="ghost" size="xs" onClick={() => table.clearSelection()}>
              Clear
            </Button>
          </div>
        );
      }}
    </table.Subscribe>
  );
}
