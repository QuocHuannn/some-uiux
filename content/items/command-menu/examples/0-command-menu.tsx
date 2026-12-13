"use client";

import { useState } from "react";
import { CommandMenu, CommandMenuTrigger, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";

export const title = "Command Menu";

const noop = () => undefined;

const ITEMS: CommandItem[] = [
  { id: "new-project", label: "New project", group: "Actions", shortcut: ["N", "P"], keywords: ["create"], onSelect: noop },
  { id: "new-prompt", label: "New prompt", group: "Actions", keywords: ["create"], onSelect: noop },
  { id: "invite", label: "Invite people", group: "Actions", onSelect: noop },
  { id: "model", label: "Switch model", group: "Actions", page: "models" },
  { id: "projects", label: "Open projects", group: "Go to", meta: "/projects", onSelect: noop },
  { id: "runs", label: "Open runs", group: "Go to", meta: "/runs", onSelect: noop },
  { id: "billing", label: "Billing", group: "Go to", meta: "/settings/billing", onSelect: noop },
];

const DOCS = ["Getting started", "Streaming responses", "Tool calls", "Rate limits", "Project settings"];

export default function CommandMenuExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3 py-10">
      <CommandMenuTrigger className="w-[290px] text-[12.5px]" label="Search or run a command..." onClick={() => setOpen(true)} />
      <p className="text-center text-[12.5px] text-muted-foreground">
        Press ⌘K / Ctrl+K, or click. Try “np”, “model”, “proj”, or type to search the docs.
      </p>
      <CommandMenu
        items={ITEMS}
        open={open}
        onOpenChange={setOpen}
        placeholder="Search or run a command..."
        pages={[
          {
            id: "models",
            title: "Switch model",
            items: ["Atlas Max 5", "Atlas 5", "Atlas Mini 5"].map((m) => ({ id: m, label: m, onSelect: noop })),
          },
        ]}
        loadGroup="Docs"
        load={async (q) => DOCS.filter((d) => d.toLowerCase().includes(q.toLowerCase())).map((d) => ({ id: `doc-${d}`, label: d, onSelect: noop }))}
      />
    </div>
  );
}
