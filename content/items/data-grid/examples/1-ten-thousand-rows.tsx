"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { DataGrid } from "@/components/ui/some-uiux/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/ui/some-uiux/data-grid/data-grid-features";
import { getFilterFn } from "@/components/ui/some-uiux/data-grid/data-grid-filters";
import { DataGridFilterMenu } from "@/components/ui/some-uiux/data-grid/data-grid-filter-menu";
import { DataGridSortMenu } from "@/components/ui/some-uiux/data-grid/data-grid-sort-menu";
import { getDataGridSelectColumn } from "@/components/ui/some-uiux/data-grid/data-grid-select-column";
import { useDataGrid } from "@/components/ui/some-uiux/data-grid/use-data-grid";
import { MODELS, SPLITS, TAGS, makeEvalCases, type EvalCase } from "../demo";

export const title = "10,000 rows";

const col = createColumnHelper<DataGridFeatures, EvalCase>();
const toOptions = (list: readonly string[]) => list.map((value) => ({ value, label: value }));
const ROWS = makeEvalCases(10_000, 42);

export default function TenThousandRows() {
  const [data, setData] = useState(ROWS);
  const filterFn = useMemo(() => getFilterFn<EvalCase>(), []);
  const columns = useMemo(
    () =>
      col.columns([
        getDataGridSelectColumn<EvalCase>({ enableRowMarkers: true, size: 64 }),
        col.accessor("id", { id: "id", header: "Case", size: 130, filterFn, enableCellEditing: false, meta: { label: "Case", variant: "text" } }),
        col.accessor("prompt", { id: "prompt", header: "Prompt", size: 300, filterFn, meta: { label: "Prompt", variant: "text" } }),
        col.accessor("model", { id: "model", header: "Model", size: 150, filterFn, meta: { label: "Model", variant: "select", options: toOptions(MODELS) } }),
        col.accessor("split", { id: "split", header: "Split", size: 120, filterFn, meta: { label: "Split", variant: "select", options: toOptions(SPLITS) } }),
        col.accessor("tags", { id: "tags", header: "Tags", size: 220, filterFn, meta: { label: "Tags", variant: "multi-select", options: toOptions(TAGS) } }),
        col.accessor("score", { id: "score", header: "Score", size: 110, filterFn, meta: { label: "Score", variant: "number", min: 0, max: 1, step: 0.01, format: { minimumFractionDigits: 2 } } }),
        col.accessor("tokens", { id: "tokens", header: "Tokens", size: 120, filterFn, meta: { label: "Tokens", variant: "number", min: 0 } }),
        col.accessor("passed", { id: "passed", header: "Passed", size: 120, filterFn, meta: { label: "Passed", variant: "boolean" } }),
        col.accessor("created", { id: "created", header: "Created", size: 140, filterFn, meta: { label: "Created", variant: "date" } }),
      ]),
    [filterFn],
  );

  const { table, ...gridProps } = useDataGrid({ data, columns, getRowId: (row) => row.id, onDataChange: setData, enableSearch: true, enablePaste: true });

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div role="toolbar" aria-label="Grid tools" className="flex flex-wrap items-center gap-1.5">
        <DataGridFilterMenu table={table} />
        <DataGridSortMenu table={table} />
        <table.Subscribe selector={(state) => state.columnFilters}>
          {() => <span className="ms-auto text-[12.5px] text-muted-foreground tabular-nums">{table.getRowModel().rows.length.toLocaleString("en-US")} of {data.length.toLocaleString("en-US")} rows</span>}
        </table.Subscribe>
      </div>
      <DataGrid {...gridProps} table={table} height={440} aria-label="Eval cases, 10,000 rows" />
    </div>
  );
}
