"use client";

import { useMemo, useState } from "react";
import { Archive, BookOpen, FileText, Folder, Lock } from "lucide-react";
import { TreeView, ancestorsOf, indexTree, type TreeViewNode } from "@/components/ui/some-uiux/tree-view/tree-view";

export const title = "Tree View";

const doc = (id: string, label: string, trailing?: string): TreeViewNode => ({ id, label, icon: <FileText />, trailing });

const ITEMS: TreeViewNode[] = [
  {
    id: "handbook",
    label: "Support handbook",
    icon: <BookOpen />,
    trailing: "12",
    children: [
      { id: "refunds", label: "Refunds", icon: <Folder />, children: [doc("refund-policy", "Refund policy", "2d"), doc("refund-macros", "Reply macros", "5d"), doc("chargebacks", "Chargebacks and disputes", "3w")] },
      { id: "shipping", label: "Shipping", icon: <Folder />, children: [doc("carriers", "Carriers and cut-off times", "1w"), doc("lost-parcels", "Lost or damaged parcels", "1w")] },
      { id: "tone", label: "Tone of voice", icon: <Folder />, children: [] },
      doc("escalation", "Escalation ladder", "4h"),
    ],
  },
  {
    id: "agents",
    label: "Agent instructions",
    icon: <BookOpen />,
    trailing: "4",
    children: [doc("triage", "Triage agent", "1d"), doc("billing", "Billing agent", "6d"), { id: "secrets", label: "Credentials", icon: <Lock />, description: "Admins only", disabled: true }],
  },
  { id: "archive", label: "Archive", icon: <Archive />, description: "Read only", children: [doc("old-faq", "FAQ 2024"), doc("old-sla", "SLA 2023")] },
];

export default function TreeViewExample() {
  const [selected, setSelected] = useState<string[]>(["refund-policy"]);
  const [opened, setOpened] = useState<string | null>(null);
  const index = useMemo(() => indexTree(ITEMS), []);
  const path = selected[0] ? [...ancestorsOf(index, selected[0]), selected[0]].map((id) => index.byId.get(id)!.node.label).join(" / ") : "Nothing selected";
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3 p-5">
      <TreeView label="Knowledge base" items={ITEMS} defaultExpanded={["handbook", "refunds"]} selected={selected} onSelectedChange={setSelected} onAction={(id, node) => !node.children && setOpened(node.label)} />
      <div className="flex flex-col gap-0.5 px-1 text-xs">
        <p className="truncate text-muted-foreground" title={path}>
          {path}
        </p>
        <p role="status" className="min-h-4 text-muted-foreground">
          {opened ? `Opened ${opened}` : "Press Enter or double-click a page to open it."}
        </p>
      </div>
    </div>
  );
}
