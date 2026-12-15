"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@/components/ui/some-uiux/tree-table/tree-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tree Table";

interface Spend {
  name: string;
  region?: string;
  resources: number;
  monthly: number;
}

const leaf = (id: string, name: string, resources: number, monthly: number, region?: string): TreeTableRow<Spend> => ({ id, data: { name, resources, monthly, region } });
const group = (id: string, name: string, children: TreeTableRow<Spend>[]): TreeTableRow<Spend> => ({
  id,
  data: { name, resources: children.reduce((n, c) => n + c.data.resources, 0), monthly: children.reduce((n, c) => n + c.data.monthly, 0) },
  children,
});

const ROWS: TreeTableRow<Spend>[] = [
  group("platform", "Platform", [
    group("gateway", "API gateway", [leaf("api-prod", "api-prod", 12, 1840, "eu-west-2"), leaf("api-staging", "api-staging", 4, 310, "eu-west-2")]),
    group("auth", "Auth service", [leaf("auth-prod", "auth-prod", 6, 960, "eu-west-2"), leaf("auth-sessions", "session-store", 2, 220, "eu-west-2")]),
    leaf("runners", "Build runners", 24, 1120),
  ]),
  group("data", "Data", [
    group("warehouse", "Warehouse", [leaf("wh-main", "warehouse-main", 8, 2380, "us-east-2"), leaf("wh-archive", "cold-archive-for-audit-logs-and-old-exports", 3, 410, "us-east-2")]),
    leaf("pipelines", "Ingest pipelines", 10, 1360, "us-east-2"),
  ]),
  group("growth", "Growth", [leaf("web", "Marketing site", 3, 180), leaf("experiments", "Experiment service", 4, 420)]),
  group("legacy", "Legacy services", [leaf("old-billing", "billing-v1", 3, 515), leaf("old-cron", "cron-box", 1, 120)]),
  leaf("sandbox", "Sandbox", 0, 0),
];

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

const COLUMNS: TreeTableColumn<Spend>[] = [
  {
    id: "name",
    header: "Name",
    width: "minmax(0, 2.6fr)",
    sortValue: (d) => d.name,
    cell: (d) => (
      <>
        <span className="truncate text-foreground">{d.name}</span>
        {d.region && <span className="hidden truncate text-xs text-muted-foreground sm:inline">{d.region}</span>}
      </>
    ),
  },
  { id: "resources", header: "Resources", width: "minmax(0, 1fr)", align: "end", hideBelow: 460, sortValue: (d) => d.resources, cell: (d) => d.resources },
  { id: "monthly", header: "Monthly", width: "minmax(92px, 0.9fr)", align: "end", sortValue: (d) => d.monthly, cell: (d) => <span className="text-foreground">{money(d.monthly)}</span> },
];

/** Totals only count leaves, so a checked parent and its children are not added twice. */
function total(rows: TreeTableRow<Spend>[], selected: Set<string>): number {
  let sum = 0;
  for (const row of rows) sum += row.children ? total(row.children, selected) : selected.has(row.id) ? row.data.monthly : 0;
  return sum;
}

const START = ["platform", "gateway"];

export default function TreeTableExample() {
  const [selection, setSelection] = useState("on");
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>(START);
  const [opened, setOpened] = useState<string | null>(null);
  const sum = total(ROWS, new Set(selected));
  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 px-4 py-8 sm:px-6">
        <TreeTable
          label="Cloud spend by team"
          rows={ROWS}
          columns={COLUMNS}
          selectable={selection === "on"}
          selected={selected}
          onSelectedChange={setSelected}
          expanded={expanded}
          onExpandedChange={setExpanded}
          rowLabel={(d) => d.name}
          onRowActivate={(row) => setOpened(row.data.name)}
        />
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 ps-1">
          <p role="status" className="text-[13px] text-muted-foreground">
            {selection === "on" ? (
              selected.length ? (
                <>
                  <span className="font-medium text-foreground tabular-nums">{money(sum)}</span> a month selected
                </>
              ) : (
                "Select rows to total their spend"
              )
            ) : opened ? (
              `Opened ${opened}`
            ) : (
              "Click a service, or press Enter on it"
            )}
          </p>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" disabled={!selected.length} onClick={() => setSelected([])}>
              Clear
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelected([]);
                setExpanded(START);
                setOpened(null);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Selection">
            <SegmentedControl
              aria-label="Selection"
              size="sm"
              value={selection}
              onValueChange={setSelection}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
