"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TreeTable, collectExpandableIds, type TreeTableColumn, type TreeTableRow } from "@/components/ui/some-uiux/tree-table/tree-table";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Deep and large";

interface Entry {
  name: string;
  size: number;
  files: number;
}

/** A repository-like tree with `count` rows and `depth` levels, built from a fixed seed so it renders the same everywhere. */
function build(count: number, depth: number): TreeTableRow<Entry>[] {
  let seed = 7;
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  /** `budget` rows at most under `path`, shared out between its children so every branch gets some. */
  const make = (path: string, level: number, budget: number): TreeTableRow<Entry>[] => {
    const out: TreeTableRow<Entry>[] = [];
    // The deepest folders take whatever is left, like a folder full of generated files.
    const width = level === depth ? budget : Math.min(budget, level === 1 ? 6 : 3 + Math.floor(next() * 4));
    let left = budget - width;
    for (let i = 0; i < width; i++) {
      const id = `${path}/${i}`;
      const share = Math.floor(left / (width - i));
      const folder = level < depth && share > 0 && (level === 1 || i === width - 1 || next() > 0.25);
      if (!folder) {
        out.push({ id, data: { name: `file-${id.split("/").slice(1).join("-")}.ts`, size: Math.round(next() * 48_000) + 400, files: 1 } });
        continue;
      }
      const kids = make(id, level + 1, share);
      left -= countRows(kids);
      out.push({
        id,
        data: { name: `${["src", "lib", "app", "core", "utils", "packages"][i % 6]}-${level}`, size: kids.reduce((n, k) => n + k.data.size, 0), files: kids.reduce((n, k) => n + k.data.files, 0) },
        children: kids,
      });
    }
    return out;
  };
  return make("r", 1, count);
}

function countRows(list: TreeTableRow<Entry>[]): number {
  let n = 0;
  for (const r of list) n += 1 + (r.children ? countRows(r.children) : 0);
  return n;
}

const kb = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${(n / 1000).toFixed(1)} kB`);

const COLUMNS: TreeTableColumn<Entry>[] = [
  { id: "name", header: "Path", width: "minmax(0, 2.4fr)", sortValue: (d) => d.name, cell: (d) => <span className="truncate font-mono text-[12.5px] text-foreground">{d.name}</span> },
  { id: "files", header: "Files", width: "minmax(0, 0.8fr)", align: "end", hideBelow: 440, sortValue: (d) => d.files, cell: (d) => d.files.toLocaleString("en-US") },
  { id: "size", header: "Size", width: "minmax(96px, 1fr)", align: "end", sortValue: (d) => d.size, cell: (d) => kb(d.size) },
];

export default function LargeTreeExample() {
  const [count, setCount] = useState("1000");
  const [depth, setDepth] = useState("8");
  const rows = useMemo(() => build(Number(count), Number(depth)), [count, depth]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  const total = useMemo(() => countRows(rows), [rows]);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[600px] flex-col gap-2 px-4 py-8 sm:px-6">
        <TreeTable
          key={`${count}-${depth}`}
          label="Repository files"
          rows={rows}
          columns={COLUMNS}
          selectable
          rowLabel={(d) => d.name}
          expanded={expanded}
          onExpandedChange={setExpanded}
          maxHeight={440}
          onRowActivate={(row) => setOpened(row.data.name)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 ps-1 text-[13px] text-muted-foreground">
          <p role="status">{opened ? `Opened ${opened}` : `${total.toLocaleString("en-US")} rows, ${expanded.length} folders open`}</p>
          <button type="button" className="rounded-[5px] px-0.5 text-[12.5px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setExpanded(expanded.length ? [] : collectExpandableIds(rows))}>
            {expanded.length ? "Collapse all" : "Open every folder"}
          </button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rows">
            <SegmentedControl
              aria-label="Rows"
              size="sm"
              value={count}
              onValueChange={(v) => (setCount(v), setExpanded([]))}
              options={[
                { value: "40", label: "40" },
                { value: "1000", label: "1,000" },
                { value: "0", label: "Empty" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Max depth">
            <SegmentedControl
              aria-label="Max depth"
              size="sm"
              value={depth}
              onValueChange={(v) => (setDepth(v), setExpanded([]))}
              options={[
                { value: "3", label: "3" },
                { value: "8", label: "8" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
