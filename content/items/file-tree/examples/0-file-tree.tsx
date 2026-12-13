"use client";

import { useState } from "react";
import { FileTree, type FileTreeNode } from "@/components/ui/some-uiux/file-tree/file-tree";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "File Tree";

const ITEMS: FileTreeNode[] = [
  {
    name: "src",
    children: [
      {
        name: "app",
        children: [
          { name: "layout.tsx" },
          { name: "page.tsx", status: "M" },
          { name: "globals.css" },
          { name: "billing", children: [{ name: "page.tsx", status: "M" }, { name: "invoice-row.tsx", status: "A" }, { name: "loading.tsx" }] },
        ],
      },
      { name: "lib", children: [{ name: "proration.ts", status: "M" }, { name: "round.ts", status: "U" }, { name: "format-money.ts" }, { name: "legacy-tax.ts", status: "D" }] },
      { name: "components", children: [{ name: "plan-card.tsx" }, { name: "usage-bar.tsx" }] },
    ],
  },
  { name: "tests", children: [{ name: "proration.test.ts", status: "M" }, { name: "invoice.test.ts" }] },
  { name: "public", children: [{ name: "logo.svg" }, { name: "og-image.png" }] },
  { name: "drafts", children: [] },
  { name: ".env.example" },
  { name: "package.json" },
  { name: "README.md" },
  { name: "tsconfig.json" },
];

export default function FileTreeExample() {
  const [selected, setSelected] = useState<string | null>("src/lib/proration.ts");
  const [opened, setOpened] = useState<string | null>(null);
  const [guides, setGuides] = useState("on");
  const [sort, setSort] = useState("folders");

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-4 sm:flex-row sm:items-start">
      <FileTree
        label="Project files"
        items={ITEMS}
        defaultExpanded={["src", "src/app", "src/lib"]}
        selected={selected}
        onSelect={(id) => setSelected(id)}
        onOpen={(id) => setOpened(id)}
        guides={guides === "on"}
        sort={sort === "folders"}
        className="w-full sm:w-[272px] sm:flex-none"
      />
      <div className="min-w-0 flex-1 rounded-[12px] border border-dashed border-border px-4 py-3 text-[13px]">
        <p className="m-0 text-[12px] text-muted-foreground">Selected</p>
        <p className="m-0 mt-0.5 truncate font-mono text-[12.5px]">{selected ?? "Nothing"}</p>
        <p className="m-0 mt-3 text-[12px] text-muted-foreground">Opened (Enter or double-click)</p>
        <p className="m-0 mt-0.5 truncate font-mono text-[12.5px]" aria-live="polite">
          {opened ?? "Nothing yet"}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Guides">
            <SegmentedControl aria-label="Guides" size="sm" value={guides} onValueChange={setGuides} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
          </PanelRow>
          <PanelRow label="Order">
            <SegmentedControl aria-label="Order" size="sm" value={sort} onValueChange={setSort} options={[{ value: "folders", label: "Folders first" }, { value: "given", label: "As given" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
