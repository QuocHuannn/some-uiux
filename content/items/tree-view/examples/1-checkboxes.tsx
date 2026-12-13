"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { TreeView, indexTree, type TreeViewNode } from "@/components/ui/some-uiux/tree-view/tree-view";

export const title = "Checkboxes";

const ITEMS: TreeViewNode[] = [
  {
    id: "files",
    label: "Files",
    children: [
      { id: "files.read", label: "Read files" },
      { id: "files.write", label: "Create and edit files" },
      { id: "files.delete", label: "Delete files", description: "Admins only", disabled: true },
    ],
  },
  {
    id: "web",
    label: "Web",
    children: [
      { id: "web.search", label: "Search the web" },
      { id: "web.browse", label: "Open pages" },
      { id: "web.download", label: "Download files" },
    ],
  },
  {
    id: "code",
    label: "Code",
    children: [
      { id: "code.run", label: "Run code in a sandbox" },
      { id: "code.install", label: "Install packages" },
      { id: "code.network", label: "Network access from the sandbox" },
    ],
  },
  {
    id: "mail",
    label: "Email",
    children: [
      { id: "mail.draft", label: "Write drafts" },
      { id: "mail.send", label: "Send on my behalf" },
    ],
  },
];

export default function CheckboxesExample() {
  const index = useMemo(() => indexTree(ITEMS), []);
  const leaves = useMemo(() => [...index.byId.values()].filter((e) => !e.kids.length && !e.node.disabled).map((e) => e.id), [index]);
  const [checked, setChecked] = useState<string[]>(["files.read", "web", "code.run", "mail.draft"]);
  const allowed = leaves.filter((id) => checked.includes(id) || checked.includes(index.byId.get(id)!.parent!)).length;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3 p-5">
      <TreeView label="Tools the agent may use" items={ITEMS} checkable checked={checked} onCheckedChange={setChecked} defaultExpanded="all" guides={false} />
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {allowed} of {leaves.length} tools allowed
        </p>
        <div className="flex gap-2">
          <Button size="xs" variant="ghost" onClick={() => setChecked([])}>
            Clear
          </Button>
          <Button size="xs" variant="secondary" onClick={() => setChecked(ITEMS.map((n) => n.id))}>
            Allow all
          </Button>
        </div>
      </div>
    </div>
  );
}
