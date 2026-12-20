"use client";

import { useState } from "react";
import { Bot, FileSearch, FlaskConical, GitBranch, KeyRound, Gauge } from "lucide-react";
import { JiggleGrid, type JiggleItem } from "@/components/ui/some-uiux/jiggle-grid/jiggle-grid";

export const title = "Pinned tools with fixed tiles";
export const flush = true;

const FIXED: Record<string, true> = { agents: true, keys: true };

const TOOLS: JiggleItem[] = [
  { id: "agents", label: "Agents", icon: <Bot />, tone: "bg-primary text-primary-foreground" },
  { id: "evals", label: "Evals", icon: <FlaskConical /> },
  { id: "traces", label: "Traces", icon: <FileSearch /> },
  { id: "branches", label: "Prompt branches", icon: <GitBranch /> },
  { id: "usage", label: "Usage", icon: <Gauge /> },
  { id: "keys", label: "API keys", icon: <KeyRound />, tone: "bg-primary text-primary-foreground" },
];

export default function PinnedToolsExample() {
  const [tools, setTools] = useState(TOOLS);
  const [editing, setEditing] = useState(false);
  return (
    <div className="flex justify-center px-4 py-8">
      <div className="w-full max-w-[300px]">
        <JiggleGrid
          items={tools}
          onItemsChange={setTools}
          editing={editing}
          onEditingChange={setEditing}
          removable={(item) => !FIXED[item.id]}
          columns={3}
          angle={1.5}
          label="Pinned tools"
          hint="Your pinned tools"
          editingHint="Agents and API keys stay"
          editLabel="Arrange"
          className="bg-card"
        />
        <p className="mt-2 px-1 text-[11px] text-muted-foreground" aria-hidden="true">
          {editing ? "Arranging…" : `${tools.length} pinned`}
        </p>
      </div>
    </div>
  );
}
