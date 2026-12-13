"use client";

import { useState } from "react";
import { Bot, Users } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { TreeView, type TreeViewNode } from "@/components/ui/some-uiux/tree-view/tree-view";

export const title = "Multiple selection";

const agent = (id: string, label: string, status: string): TreeViewNode => ({ id, label, icon: <Bot />, trailing: status });

const ITEMS: TreeViewNode[] = [
  { id: "support", label: "Support", icon: <Users />, children: [agent("triage", "triage-bot", "Running"), agent("refunds", "refund-helper", "Idle"), agent("vip", "vip-concierge", "Running"), agent("csat", "csat-survey", "Paused")] },
  { id: "growth", label: "Growth", icon: <Users />, children: [agent("leads", "lead-enricher", "Running"), agent("outreach", "outreach-writer", "Idle"), agent("seo", "seo-auditor", "Idle")] },
  { id: "eng", label: "Engineering", icon: <Users />, children: [agent("review", "code-reviewer", "Running"), agent("flaky", "flaky-test-hunter", "Running"), { ...agent("deploy", "deploy-guard", "Locked"), disabled: true }] },
];

export default function MultipleSelectionExample() {
  const [selected, setSelected] = useState<string[]>(["triage", "vip"]);
  const agents = selected.filter((id) => !ITEMS.some((t) => t.id === id));
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3 p-5">
      <TreeView label="Agents by team" items={ITEMS} selectionMode="multiple" selected={selected} onSelectedChange={setSelected} defaultExpanded="all" />
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {agents.length === 0 ? "No agents selected" : `${agents.length} ${agents.length === 1 ? "agent" : "agents"} selected`}
        </p>
        <Button size="xs" variant="secondary" onClick={() => setSelected([])}>
          Pause selected
        </Button>
      </div>
      <p className="px-1 text-xs leading-5 text-muted-foreground">
        <Kbd size="sm">Shift</Kbd> + click or arrows for a range, <Kbd size="sm">⌘</Kbd>/<Kbd size="sm">Ctrl</Kbd> + click to add one, <Kbd size="sm">Ctrl</Kbd> <Kbd size="sm">A</Kbd> for all.
      </p>
    </div>
  );
}
