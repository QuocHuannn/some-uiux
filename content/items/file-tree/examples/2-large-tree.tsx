"use client";

import { FileTree, type FileTreeNode } from "@/components/ui/some-uiux/file-tree/file-tree";

export const title = "Large tree, long names";

const pages = (n: number): FileTreeNode[] => Array.from({ length: n }, (_, i) => ({ name: `page-${i + 1}.tsx` }));

const ITEMS: FileTreeNode[] = [
  {
    name: "packages",
    children: [
      {
        name: "web",
        children: [
          { name: "routes", children: pages(24) },
          { name: "a-component-file-with-a-very-long-descriptive-name-that-will-not-fit.tsx", status: "M" },
          { name: "deeply", children: [{ name: "nested", children: [{ name: "folders", children: [{ name: "keep", children: [{ name: "their-guides.ts", status: "A" }] }] }] }] },
        ],
      },
      { name: "api", children: [{ name: "server.ts" }, { name: "handlers", children: pages(8).map((p) => ({ name: p.name.replace("page", "handler").replace("tsx", "ts") })) }] },
    ],
  },
  { name: "scripts", children: [{ name: "seed.sql" }, { name: "migrate.sh" }] },
  { name: "pnpm-lock.yaml" },
];

export default function LargeTreeExample() {
  return (
    <div className="mx-auto w-full max-w-[340px] py-4">
      <FileTree label="Monorepo files" items={ITEMS} defaultExpanded="all" maxHeight={360} />
    </div>
  );
}
