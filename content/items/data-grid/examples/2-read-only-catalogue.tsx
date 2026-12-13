"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { useMemo } from "react";
import { DataGrid } from "@/components/ui/some-uiux/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/ui/some-uiux/data-grid/data-grid-features";
import { getDataGridSelectColumn } from "@/components/ui/some-uiux/data-grid/data-grid-select-column";
import { useDataGrid } from "@/components/ui/some-uiux/data-grid/use-data-grid";
import { MODEL_CATALOGUE, type ModelRow } from "../demo";

export const title = "Read-only, compact";

const col = createColumnHelper<DataGridFeatures, ModelRow>();
const price = { style: "currency", currency: "USD", minimumFractionDigits: 2 } as const;

export default function ReadOnlyCatalogue() {
  const columns = useMemo(
    () =>
      col.columns([
        getDataGridSelectColumn<ModelRow>({ readOnly: true, size: 44 }),
        col.accessor("name", { id: "name", header: "Model", size: 170, meta: { label: "Model", variant: "text" } }),
        col.accessor("provider", { id: "provider", header: "Provider", size: 130, meta: { label: "Provider", variant: "text" } }),
        col.accessor("context", { id: "context", header: "Context", size: 120, meta: { label: "Context", variant: "number", format: { notation: "compact" } } }),
        col.accessor("inputPrice", { id: "inputPrice", header: "Input / 1M", size: 120, meta: { label: "Input / 1M", variant: "number", format: price } }),
        col.accessor("outputPrice", { id: "outputPrice", header: "Output / 1M", size: 120, meta: { label: "Output / 1M", variant: "number", format: price } }),
        col.accessor("streaming", { id: "streaming", header: "Streaming", size: 110, meta: { label: "Streaming", variant: "boolean" } }),
        col.accessor("released", { id: "released", header: "Released", size: 130, meta: { label: "Released", variant: "date" } }),
      ]),
    [],
  );
  const { table, ...gridProps } = useDataGrid({ data: MODEL_CATALOGUE, columns, getRowId: (row) => row.id, readOnly: true, enableSearch: true, initialState: { rowHeight: "short" } });

  return <DataGrid {...gridProps} table={table} height={320} stretchColumns aria-label="Model catalogue" className="w-full" />;
}
