"use client";

import { useMemo, useState } from "react";
import { FileTree, folderIds, indexTree, type FileTreeNode } from "@/components/ui/some-uiux/file-tree/file-tree";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Changed files";

const Counts = ({ add, del }: { add: number; del: number }) => (
  <span className="inline-flex gap-1.5">
    {add > 0 && <span className="text-emerald-700 dark:text-emerald-400">+{add}</span>}
    {del > 0 && <span className="text-red-700 dark:text-red-400">−{del}</span>}
  </span>
);

const ITEMS: FileTreeNode[] = [
  {
    name: "src",
    children: [
      { name: "billing", children: [{ name: "proration.ts", status: "M", meta: <Counts add={18} del={6} /> }, { name: "round.ts", status: "A", meta: <Counts add={24} del={0} /> }] },
      { name: "invoices", children: [{ name: "invoice-row.tsx", status: "M", meta: <Counts add={4} del={2} /> }, { name: "legacy-tax.ts", status: "D", meta: <Counts add={0} del={41} /> }] },
    ],
  },
  { name: "tests", children: [{ name: "billing", children: [{ name: "proration.test.ts", status: "M", meta: <Counts add={31} del={3} /> }] }] },
];

export default function ChangedFilesExample() {
  const all = useMemo(() => folderIds(indexTree(ITEMS, true)), []);
  const [expanded, setExpanded] = useState<string[]>(all);
  const allOpen = expanded.length === all.length;

  return (
    <div className="mx-auto w-full max-w-[420px] py-4">
      <section aria-labelledby="ft-changes" className="overflow-hidden rounded-[14px] border border-border bg-card">
        <header className="flex min-h-11 items-center gap-3 border-b border-border bg-muted/40 py-2 pr-4 pl-4">
          <h3 id="ft-changes" className="m-0 text-[13.5px] font-semibold">
            Changes
          </h3>
          <p className="m-0 text-[12.5px] text-muted-foreground">5 files</p>
          <Button variant="quiet" size="sm" className="ml-auto" onClick={() => setExpanded(allOpen ? [] : all)}>
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </header>
        <div className="p-1.5">
          <FileTree flush label="Changed files" items={ITEMS} expanded={expanded} onExpandedChange={setExpanded} />
        </div>
      </section>
    </div>
  );
}
