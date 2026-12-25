"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { DataGrid } from "@/components/ui/some-uiux/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/ui/some-uiux/data-grid/data-grid-features";
import { getDataGridSelectColumn } from "@/components/ui/some-uiux/data-grid/data-grid-select-column";
import { DataGridViewMenu } from "@/components/ui/some-uiux/data-grid/data-grid-view-menu";
import { useDataGrid } from "@/components/ui/some-uiux/data-grid/use-data-grid";

export const title = "Arrange the columns";

interface Plant {
  id: string;
  plant: string;
  pot: string;
  bench: string;
  water: string;
  price: number;
  stock: number;
  sow: string;
}

const NAMES = ["Lavender", "Rosemary", "Lemon thyme", "Sage", "Foxglove", "Hellebore", "Sea holly", "Yarrow", "Catmint", "Bay", "Fennel", "Oregano", "Astrantia", "Geum", "Salvia", "Verbena"];
const POTS = ["9 cm", "1 L", "2 L"];
const WATER = ["Dry", "Even", "Damp"];
const START: Plant[] = Array.from({ length: 48 }, (_, i) => ({
  id: `plant_${i + 1}`,
  plant: `${NAMES[i % NAMES.length]}, ${POTS[Math.floor(i / NAMES.length)]}`,
  pot: POTS[Math.floor(i / NAMES.length)]!,
  bench: `${"ABCD"[i % 4]}${1 + (i % 7)}`,
  water: WATER[(i * 5) % 3]!,
  price: 3.5 + ((i * 7) % 12) * 0.5,
  stock: (i * 13) % 60,
  sow: `2026-0${1 + (i % 4)}-${10 + (i % 18)}`,
}));
const options = (list: string[]) => list.map((value) => ({ value, label: value }));
const PINS = { start: ["select", "plant"], end: [] };
const col = createColumnHelper<DataGridFeatures, Plant>();

export default function ArrangeTheColumns() {
  const [data, setData] = useState(START);
  const columns = useMemo(
    () =>
      col.columns([
        getDataGridSelectColumn<Plant>({ enableRowMarkers: true }),
        col.accessor("plant", { id: "plant", header: "Plant", size: 150, meta: { label: "Plant", variant: "text" } }),
        col.accessor("pot", { id: "pot", header: "Pot", size: 110, meta: { label: "Pot", variant: "select", options: options(POTS) } }),
        col.accessor("bench", { id: "bench", header: "Bench", size: 120, meta: { label: "Bench", variant: "text" } }),
        col.accessor("water", { id: "water", header: "Water", size: 130, meta: { label: "Water", variant: "select", options: options(WATER) } }),
        col.accessor("sow", { id: "sow", header: "Sown", size: 150, meta: { label: "Sown", variant: "date" } }),
        col.accessor("price", { id: "price", header: "Price", size: 120, meta: { label: "Price", variant: "number", min: 0, step: 0.5, format: { style: "currency", currency: "GBP" } } }),
        col.accessor("stock", { id: "stock", header: "In stock", size: 120, meta: { label: "In stock", variant: "number", min: 0, step: 1 } }),
      ]),
    [],
  );
  const { table, ...gridProps } = useDataGrid({ data, columns, getRowId: (row) => row.id, onDataChange: setData, enableColumnDrag: true, initialState: { columnPinning: PINS } });

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div role="toolbar" aria-label="Grid tools" className="flex flex-wrap items-center gap-1.5">
        <p className="text-[12.5px] text-muted-foreground">Open a header to sort, pin, move or hide its column.</p>
        <span className="ms-auto flex items-center gap-1">
          <DataGridViewMenu table={table} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              table.setColumnVisibility({});
              table.setColumnOrder([]);
              table.setColumnPinning(PINS);
              table.setSorting([]);
            }}
          >
            Reset columns
          </Button>
        </span>
      </div>
      <DataGrid {...gridProps} table={table} height={380} aria-label="Nursery stock" />
    </div>
  );
}
