"use client";

import { useState } from "react";
import { ConversationList, nextAfterDelete, type Conversation } from "@/components/ui/some-uiux/blocks/chat/conversation-list";

export const title = "Archive and restore";

const NOW = new Date(2026, 4, 7, 11, 30).getTime();
const H = 3_600_000;
const D = 24 * H;

const INITIAL: Conversation[] = [
  { id: "a1", title: "Greenhouse watering schedule", updatedAt: NOW - 40 * 60_000, pinned: true },
  { id: "a2", title: "Which tomato variety for a cold frame", updatedAt: NOW - 3 * H },
  { id: "a3", title: "Compost ratios for kitchen scraps", updatedAt: NOW - D - 2 * H },
  { id: "a4", title: "Repair plan for the rain barrel", updatedAt: NOW - 4 * D },
  { id: "a5", title: "Last autumn's seed order", updatedAt: NOW - 61 * D, archived: true },
  { id: "a6", title: "Frost dates for the valley", updatedAt: NOW - 95 * D, archived: true },
  { id: "a7", title: "Old shed layout sketches", updatedAt: NOW - 140 * D, archived: true },
];

export default function ArchiveExample() {
  const [list, setList] = useState(INITIAL);
  const [active, setActive] = useState<string | null>("a2");

  return (
    <div className="flex justify-center px-4 py-6">
      <div className="flex w-full max-w-[384px] flex-col gap-3">
        <div className="h-[420px] overflow-hidden rounded-2xl border bg-card p-2">
          <ConversationList
            conversations={list}
            activeId={active}
            now={NOW}
            onSelect={setActive}
            onPin={(id, pinned) => setList((l) => l.map((c) => (c.id === id ? { ...c, pinned } : c)))}
            onArchive={(id, archived) => setList((l) => l.map((c) => (c.id === id ? { ...c, archived, pinned: archived ? false : c.pinned } : c)))}
            onRename={(id, title) => setList((l) => l.map((c) => (c.id === id ? { ...c, title } : c)))}
            onDelete={(c) => {
              if (c.id === active) setActive(nextAfterDelete(list, c.id));
              setList((l) => l.filter((x) => x.id !== c.id));
            }}
            className="h-full"
          />
        </div>
        <p className="text-[12.5px] leading-[18px] text-muted-foreground">Archive a chat from its row menu and it drops into the folded section at the bottom; Unarchive brings it back to its day. A search opens the section and looks inside it too.</p>
      </div>
    </div>
  );
}
