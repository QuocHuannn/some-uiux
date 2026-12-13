"use client";

import { useState } from "react";
import { FileText, Folder, Table2 } from "lucide-react";
import { ColumnBrowser, resolvePath, type ColumnBrowserNode } from "@/components/ui/some-uiux/column-browser/column-browser";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Pick a source";

const doc = (id: string, label: string, trailing: string): ColumnBrowserNode => ({ id, label, icon: <FileText />, trailing });
const sheet = (id: string, label: string, trailing: string): ColumnBrowserNode => ({ id, label, icon: <Table2 />, trailing });

const SOURCES: ColumnBrowserNode[] = [
  {
    id: "handbook",
    label: "Support handbook",
    icon: <Folder />,
    children: [
      {
        id: "refunds",
        label: "Refunds",
        icon: <Folder />,
        children: [doc("refund-policy", "Refund policy 2026", "14 KB"), doc("chargebacks", "Chargebacks and disputes", "9 KB"), doc("partial", "Partial refunds for annual plans that renew mid-cycle", "6 KB")],
      },
      { id: "shipping", label: "Shipping", icon: <Folder />, children: [doc("carriers", "Carriers and cut-off times", "4 KB")] },
      { id: "drafts", label: "Drafts", icon: <Folder />, children: [] },
      doc("tone", "Tone of voice", "3 KB"),
    ],
  },
  {
    id: "evals",
    label: "Eval datasets",
    icon: <Folder />,
    children: [sheet("golden", "Golden answers", "1,240 rows"), sheet("adversarial", "Adversarial prompts", "380 rows"), sheet("regressions", "Regressions from November", "57 rows")],
  },
  {
    id: "contracts",
    label: "Contracts",
    icon: <Folder />,
    children: Array.from({ length: 24 }, (_, i) => doc(`msa-${i + 1}`, `Master agreement ${String(i + 1).padStart(2, "0")}`, `${18 + ((i * 7) % 40)} KB`)),
  },
];

export default function PickASourceExample() {
  const [path, setPath] = useState<string[]>(["handbook", "refunds"]);
  const [attached, setAttached] = useState<string[]>([]);
  const node = resolvePath(SOURCES, path).at(-1);
  const leaf = node && !node.children ? node : null;

  const attach = (n: ColumnBrowserNode) => setAttached((a) => (a.includes(n.label) ? a : [...a, n.label]));

  return (
    <div className="mx-auto flex w-full max-w-[692px] flex-col gap-3">
      <ColumnBrowser
        aria-label="Knowledge sources"
        items={SOURCES}
        value={path}
        onValueChange={setPath}
        onOpen={(n) => !n.children && attach(n)}
        pathBar
        columnWidth={220}
        height={232}
        emptyLabel="No documents"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button size="sm" disabled={!leaf} onClick={() => leaf && attach(leaf)}>
          Attach to agent
        </Button>
        <p role="status" className="m-0 min-w-0 flex-1 text-[12px] text-muted-foreground">
          {attached.length ? `Attached: ${attached.join(", ")}` : "Pick a document or dataset, then attach it. Enter attaches too."}
        </p>
      </div>
    </div>
  );
}
