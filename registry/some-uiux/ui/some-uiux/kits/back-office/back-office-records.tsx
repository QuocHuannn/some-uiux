"use client";

import { cn } from "@/lib/some-uiux/utils";
import { Badge } from "../../badge";
import { Button } from "../../button";
import { Chart } from "../../chart/chart";
import { DataTable, type DataColumn } from "../../data-table/data-table";
import { ALARM, CONSIGNMENTS, LIMIT, MOVES, type Consignment } from "./back-office-content";
import { BackOfficeFrame, ScreenHeader } from "./back-office-frame";

const COLUMNS: DataColumn<Consignment>[] = [
  { id: "id", header: "Number", accessor: "id", width: 92, cell: (r) => <span className="font-mono text-[12.5px]">{r.id}</span> },
  { id: "goods", header: "Goods", accessor: "goods", cell: (r) => <span className="font-medium">{r.goods}</span> },
  { id: "state", header: "State", accessor: "state", width: 176, variant: "select", cell: (r) => <Badge tone={r.state === "On hold" ? "warning" : "neutral"} variant={r.state === "In store" ? "outline" : "soft"}>{r.state}</Badge> },
  { id: "customer", header: "Customer", accessor: "customer", variant: "select" },
  { id: "room", header: "Room", accessor: "room", width: 92, variant: "select" },
  { id: "pallets", header: "Pallets", accessor: "pallets", align: "end", width: 92, cell: (r) => <span className="font-mono text-[12.5px]">{r.pallets}</span> },
  { id: "warmest", header: "Warmest", accessor: "warmest", align: "end", width: 108, cell: (r) => <span className={cn("font-mono text-[12.5px]", r.warmest > LIMIT && cn("font-medium", ALARM))}>{r.warmest.toFixed(1).replace("-", "−")} °C</span> },
  { id: "leaves", header: "Leaves", accessor: "leaves", sortable: false, width: 88 },
];

/** The records: the trend, then the rows. */
export function BackOfficeRecords() {
  return (
    <BackOfficeFrame active="consignments">
      <ScreenHeader title="Consignments" text="Two are on hold while Room 4 is above its limit." action={<Button>Book a delivery</Button>} />
      <section aria-labelledby="moves" className="rounded-xl border bg-card px-4 pt-4 pb-3 sm:px-5">
        <h2 id="moves" className="font-heading mb-2 text-[15px] font-semibold">
          Pallets in and out, October
        </h2>
        <Chart
          type="bar"
          data={MOVES}
          x="day"
          series={[
            { key: "into", label: "In", color: "var(--foreground)" },
            { key: "out", label: "Out", color: "var(--chart-4)" },
          ]}
          label="Pallets in and out a day, 1 to 14 October"
          height={150}
        />
      </section>
      {/* The same card as the others: corners, border, fill, no shadow. */}
      <DataTable rows={CONSIGNMENTS} columns={COLUMNS} getRowId={(r) => r.id} aria-label="Consignments" noun={["consignment", "consignments"]} selectable search={false} filterBar controls={false} pageSize={10} defaultDensity="compact" className="rounded-xl [border-color:var(--border)] shadow-none dark:shadow-none dark:[background:var(--card)] dark:[&_thead_th]:[background:var(--card)] [&_thead_th:first-child]:text-start max-sm:[&_table]:w-max max-sm:[&_table]:min-w-full" />
    </BackOfficeFrame>
  );
}
