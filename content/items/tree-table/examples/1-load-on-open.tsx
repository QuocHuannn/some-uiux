"use client";

import { useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@/components/ui/some-uiux/tree-table/tree-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Load on open";

interface Node {
  name: string;
  kind: "region" | "cluster" | "node";
  cpu: number;
  pods: number;
}

const ROOTS: TreeTableRow<Node>[] = [
  { id: "eu", data: { name: "eu-central", kind: "region", cpu: 61, pods: 412 }, hasChildren: true },
  { id: "us", data: { name: "us-east", kind: "region", cpu: 74, pods: 688 }, hasChildren: true },
  { id: "ap", data: { name: "ap-southeast", kind: "region", cpu: 38, pods: 156 }, hasChildren: true },
  { id: "sa", data: { name: "sa-east (no clusters yet)", kind: "region", cpu: 0, pods: 0 }, hasChildren: true },
];

/** Pretend API: three clusters per region, then the nodes of a cluster. */
function children(row: TreeTableRow<Node>): TreeTableRow<Node>[] {
  if (row.id === "sa") return [];
  if (row.data.kind === "region") {
    return ["primary", "replica", "batch-jobs"].map((c, i) => ({ id: `${row.id}/${c}`, data: { name: c, kind: "cluster", cpu: (row.data.cpu + i * 13) % 96, pods: Math.round(row.data.pods / (i + 2)) }, hasChildren: true }));
  }
  return Array.from({ length: 5 }, (_, i) => ({ id: `${row.id}/n${i}`, data: { name: `node-${String(i + 1).padStart(2, "0")}`, kind: "node", cpu: (row.data.cpu * (i + 3)) % 97, pods: (i * 7 + 9) % 40 } }));
}

const COLUMNS: TreeTableColumn<Node>[] = [
  { id: "name", header: "Name", width: "minmax(0, 2fr)", sortValue: (d) => d.name, cell: (d) => <span className="truncate text-foreground">{d.name}</span> },
  {
    id: "cpu",
    header: "CPU",
    width: "minmax(0, 1.2fr)",
    sortValue: (d) => d.cpu,
    cell: (d) => (
      <span className="flex w-full min-w-0 items-center gap-2">
        <span aria-hidden="true" className="h-1.5 min-w-6 flex-1 overflow-hidden rounded-full bg-muted">
          <span className="block h-full origin-left rounded-full bg-foreground/45 rtl:origin-right" style={{ transform: `scaleX(${d.cpu / 100})` }} />
        </span>
        <span className="w-9 text-end tabular-nums">{d.cpu}%</span>
      </span>
    ),
  },
  { id: "pods", header: "Pods", width: "80px", align: "end", hideBelow: 420, sortValue: (d) => d.pods, cell: (d) => d.pods },
];

export default function LoadOnOpenExample() {
  const [mode, setMode] = useState("ok");
  const attempts = useRef(new Map<string, number>());
  return (
    <>
      <div className="mx-auto w-full max-w-[560px] px-4 py-8 sm:px-6">
        <TreeTable
          label="Clusters by region"
          rows={ROOTS}
          columns={COLUMNS}
          selectable
          rowLabel={(d) => d.name}
          maxHeight={420}
          loadChildren={(row) =>
            new Promise((resolve, reject) => {
              const tries = (attempts.current.get(row.id) ?? 0) + 1;
              attempts.current.set(row.id, tries);
              const fail = mode === "fail" || (mode === "once" && tries === 1);
              window.setTimeout(() => (fail ? reject(new Error("timeout")) : resolve(children(row))), 900);
            })
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Loads">
            <SegmentedControl
              aria-label="Loads"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "ok", label: "Succeed" },
                { value: "once", label: "Fail once" },
                { value: "fail", label: "Fail" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
