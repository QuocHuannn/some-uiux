"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { CheckCheckIcon, HashIcon, Redo2Icon, Undo2Icon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { DataGrid } from "@/components/ui/some-uiux/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/ui/some-uiux/data-grid/data-grid-features";
import { getDataGridSelectColumn } from "@/components/ui/some-uiux/data-grid/data-grid-select-column";
import type { CellError, ContextMenuCustomItems } from "@/components/ui/some-uiux/data-grid/data-grid-types";
import { useDataGrid } from "@/components/ui/some-uiux/data-grid/use-data-grid";
import { ExamplePanel } from "@/components/docs/example-kit";
import { EVAL_CASES, MODELS, type EvalCase } from "../demo";

export const title = "Reorder, validate, act";

const col = createColumnHelper<DataGridFeatures, EvalCase>();

/** Twenty cases, two of them already wrong, so the grid opens with invalid cells to fix. */
const START: EvalCase[] = EVAL_CASES.slice(0, 20).map((row, i) => (i === 2 ? { ...row, score: 1.4 } : i === 5 ? { ...row, trace: "traces.example.com/run/6" } : row));

/** The rules' messages, which also tell their errors from the grid's own (a pasted number it could not read). */
const RULES = { prompt: "A case needs a prompt", score: "Scores run from 0 to 1", trace: "Trace links start with https://" } as const;

/** The app's own rules: checked after every edit, paste, undo and redo. */
function validate(rows: EvalCase[]): CellError[] {
  const errors: CellError[] = [];
  for (const row of rows) {
    if (!row.prompt.trim()) errors.push({ rowId: row.id, columnId: "prompt", message: RULES.prompt });
    if (row.score !== null && (row.score < 0 || row.score > 1)) errors.push({ rowId: row.id, columnId: "score", message: RULES.score });
    if (row.trace && !row.trace.startsWith("https://")) errors.push({ rowId: row.id, columnId: "trace", message: RULES.trace });
  }
  return errors;
}

let nextId = 1;

export default function ReorderValidateAct() {
  const [data, setData] = useState<EvalCase[]>(START);
  const [copied, setCopied] = useState("");
  const undoRef = useRef<HTMLButtonElement>(null);
  const redoRef = useRef<HTMLButtonElement>(null);

  const columns = useMemo(
    () =>
      col.columns([
        getDataGridSelectColumn<EvalCase>({ enableRowMarkers: true }),
        col.accessor("prompt", { id: "prompt", header: "Prompt", size: 260, minSize: 180, meta: { label: "Prompt", variant: "text" } }),
        col.accessor("model", { id: "model", header: "Model", size: 160, minSize: 120, meta: { label: "Model", variant: "select", options: MODELS.map((value) => ({ value, label: value })) } }),
        col.accessor("score", { id: "score", header: "Score", size: 110, minSize: 90, meta: { label: "Score", variant: "number", step: 0.01, format: { minimumFractionDigits: 2, maximumFractionDigits: 2 } } }),
        col.accessor("tokens", { id: "tokens", header: "Tokens", size: 124, minSize: 100, meta: { label: "Tokens", variant: "number", min: 0, step: 1 } }),
        col.accessor("trace", { id: "trace", header: "Trace", size: 250, minSize: 160, meta: { label: "Trace", variant: "url" } }),
        col.accessor("reviewed", { id: "reviewed", header: "Reviewed", size: 140, minSize: 100, meta: { label: "Reviewed", variant: "boolean", control: "switch" } }),
      ]),
    [],
  );

  const createRow = useCallback((): EvalCase => ({ ...START[0]!, id: `case_added_${nextId++}`, prompt: "", expected: "", score: null, tokens: null, trace: "", reviewed: false, files: [] }), []);

  const { table, ...gridProps } = useDataGrid({
    data,
    columns,
    getRowId: (row) => row.id,
    onDataChange: setData,
    createRow,
    enableColumnDrag: true,
    enablePaste: true,
    enableRowDeletion: true,
    initialState: { columnPinning: { start: ["select"], end: [] }, cellErrors: validate(START) },
  });

  // New data in, the rule errors recomputed. Errors the grid raised itself (a pasted number it could not read) stay,
  // in any column.
  useEffect(() => {
    table.setCellErrors((errors) => [...errors.filter((error) => RULES[error.columnId as keyof typeof RULES] !== error.message), ...validate(data)]);
  }, [table, data]);

  // The button that just emptied its stack disables under focus; hand focus to its twin, which that press enabled
  // (after the next paint, once the twin is no longer disabled).
  const step = (which: "undo" | "redo") => {
    if (which === "undo") table.undo();
    else table.redo();
    const spent = which === "undo" ? !table.getCanUndo() : !table.getCanRedo();
    if (spent) requestAnimationFrame(() => (which === "undo" ? redoRef : undoRef).current?.focus());
  };

  const contextMenuItems = useCallback(
    (rowIds: string[]): ContextMenuCustomItems => ({
      label: `${rowIds.length} ${rowIds.length === 1 ? "case" : "cases"}`,
      start: [
        {
          id: "review",
          label: "Mark reviewed",
          icon: <CheckCheckIcon />,
          // Through updateCells, so Undo takes it back like any edit.
          onSelect: () => table.updateCells(rowIds.map((rowId) => ({ rowId, columnId: "reviewed", value: true }))),
        },
      ],
      end: [
        {
          id: "copy-ids",
          label: "Copy case IDs",
          icon: <HashIcon />,
          onSelect: () => {
            void navigator.clipboard?.writeText(rowIds.join("\n")).then(
              () => setCopied(`Copied ${rowIds.length} ${rowIds.length === 1 ? "ID" : "IDs"}`),
              () => setCopied("Could not reach the clipboard"),
            );
          },
        },
      ],
    }),
    [table],
  );

  const errorCount = validate(data).length;

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div role="toolbar" aria-label="Grid tools" className="flex flex-wrap items-center gap-1.5">
        <p className="text-[12.5px] text-muted-foreground">Drag a header to move its column · right-click cells for actions</p>
        <span className="ms-auto flex items-center gap-1">
          <table.Subscribe selector={(state) => state.undoRedo}>
            {() => (
              <>
                <Button ref={undoRef} variant="ghost" size="sm" aria-label="Undo" disabled={!table.getCanUndo()} onClick={() => step("undo")} icon={<Undo2Icon />} />
                <Button ref={redoRef} variant="ghost" size="sm" aria-label="Redo" disabled={!table.getCanRedo()} onClick={() => step("redo")} icon={<Redo2Icon />} />
              </>
            )}
          </table.Subscribe>
        </span>
      </div>
      <DataGrid {...gridProps} table={table} height={420} aria-label="Eval cases to check" contextMenuItems={contextMenuItems} />
      <p className="text-[12.5px] text-muted-foreground tabular-nums" aria-live="polite">
        {errorCount === 0 ? "Every case passes the checks" : `${errorCount} ${errorCount === 1 ? "cell needs" : "cells need"} a fix`}
        {copied && ` · ${copied}`}
      </p>
      <ExamplePanel>
        <Button variant="secondary" size="sm" onClick={() => setData(START)}>
          Reset data
        </Button>
      </ExamplePanel>
    </div>
  );
}
