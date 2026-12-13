"use client";

import { useState } from "react";
import { Database, Globe, Server } from "lucide-react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TreeView, type TreeViewNode } from "@/components/ui/some-uiux/tree-view/tree-view";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Load on open";

const ROOTS: TreeViewNode[] = [
  { id: "eu", label: "eu-central", icon: <Globe />, hasChildren: true },
  { id: "us", label: "us-east", icon: <Globe />, hasChildren: true },
  { id: "ap", label: "ap-southeast", icon: <Globe />, hasChildren: true },
  { id: "empty", label: "sa-east (no clusters yet)", icon: <Globe />, hasChildren: true },
];

/** Pretend API: clusters per region, then 240 shards in one cluster to show a long list. */
function fetchChildren(node: TreeViewNode): TreeViewNode[] {
  if (node.id === "empty") return [];
  if (node.id.split("/").length === 1) {
    return ["primary", "replica", "analytics-warehouse-with-a-very-long-cluster-name"].map((c) => ({ id: `${node.id}/${c}`, label: c, icon: <Database />, hasChildren: true }));
  }
  const many = node.id.endsWith("primary");
  return Array.from({ length: many ? 240 : 4 }, (_, i) => ({ id: `${node.id}/${i}`, label: `shard-${String(i + 1).padStart(3, "0")}`, icon: <Server />, trailing: `${(i * 37) % 90 + 5} ms` }));
}

export default function LoadOnOpenExample() {
  const [mode, setMode] = useState("ok");
  return (
    <>
      <div className="mx-auto w-full max-w-sm p-5">
        <TreeView
          label="Clusters by region"
          items={ROOTS}
          selectionMode="single"
          maxHeight={340}
          defaultExpanded={["eu"]}
          loadChildren={(node) =>
            new Promise((resolve, reject) => {
              const fail = mode === "fail";
              window.setTimeout(() => (fail ? reject(new Error("timeout")) : resolve(fetchChildren(node))), 700);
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
                { value: "fail", label: "Fail" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
