"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Rows that travel when sorted";

type Harvest = { id: string; crop: string; plot: string; kg: number; picked: number };

// Picked is a day of September, so the demo reads the same on every machine.
const HARVEST: Harvest[] = [
  { id: "h1", crop: "Runner beans", plot: "North 3", kg: 4.2, picked: 16 },
  { id: "h2", crop: "Courgettes", plot: "South 1", kg: 9.6, picked: 4 },
  { id: "h3", crop: "Beetroot", plot: "North 1", kg: 2.8, picked: 22 },
  { id: "h4", crop: "Potatoes, second early", plot: "East 2", kg: 14.5, picked: 9 },
  { id: "h5", crop: "Sweetcorn", plot: "South 4", kg: 6.1, picked: 19 },
  { id: "h6", crop: "Chard", plot: "East 1", kg: 1.9, picked: 26 },
  { id: "h7", crop: "Squash", plot: "South 2", kg: 11.3, picked: 30 },
];

const COLUMNS: DataColumn<Harvest>[] = [
  { id: "crop", header: "Crop", accessor: "crop", sortable: true, cell: (r) => <span className="font-[450]">{r.crop}</span> },
  { id: "plot", header: "Plot", accessor: "plot", sortable: true },
  { id: "kg", header: "Weight", accessor: "kg", align: "end", sortable: true, cell: (r) => `${r.kg.toFixed(1)} kg` },
  { id: "picked", header: "Picked", accessor: "picked", align: "end", sortable: true, cell: (r) => `${r.picked} Sep` },
];

const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export default function DataTableGlideExample() {
  const [glide, setGlide] = useState("on");
  const [sort, setSort] = useState<{ id: string; desc: boolean }[]>([]);
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTable
        title="Harvest log"
        rows={HARVEST}
        columns={COLUMNS}
        getRowId={(r) => r.id}
        pageSize={false}
        controls={false}
        glide={glide === "on"}
        sort={sort}
        onSortChange={setSort}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Glide">
            <SegmentedControl aria-label="Glide" size="sm" options={ON_OFF} value={glide} onValueChange={setGlide} />
          </PanelRow>
          <PanelRow label="Sort">
            <Button size="sm" variant="secondary" onClick={() => setSort([{ id: "kg", desc: true }])}>
              Heaviest first
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setSort([])}>
              As logged
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
