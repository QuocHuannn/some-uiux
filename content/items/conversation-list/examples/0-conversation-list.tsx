"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ConversationList, nextAfterDelete, type Conversation } from "@/components/ui/some-uiux/blocks/chat/conversation-list";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Conversation List";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const NOW = new Date(2026, 10, 18, 15, 0).getTime();
const H = 3_600_000;
const D = 24 * H;

const INITIAL: Conversation[] = [
  { id: "c1", title: "Quarterly pricing report", updatedAt: NOW - 6 * D, pinned: true },
  { id: "c2", title: "Why did the nightly eval drop?", updatedAt: NOW - 2 * H },
  { id: "c3", title: "Draft the 0.10 release notes", updatedAt: NOW - D - H },
  { id: "c4", title: "Refactor the retry helper", updatedAt: NOW - D - 5 * H },
  { id: "c5", title: "Compare database hosting options", updatedAt: NOW - 3 * D },
  { id: "c6", title: "Onboarding email copy", updatedAt: NOW - 4 * D },
  { id: "c7", title: "Meeting notes, design review", updatedAt: NOW - 5 * D },
  { id: "c8", title: "Cron expression for weekdays at 9", updatedAt: NOW - 8 * D },
  { id: "c9", title: "Explain the billing webhook retries", updatedAt: NOW - 9 * D },
  { id: "c10", title: "Name ideas for the CLI", updatedAt: NOW - 12 * D },
];

type Feature = "search" | "pin" | "rename" | "delete";

export default function ConversationListExample() {
  const [list, setList] = useState(INITIAL);
  const [active, setActive] = useState<string | null>("c2");
  const [on, setOn] = useState<Record<Feature, boolean>>({ search: true, pin: true, rename: true, delete: true });
  const toggle = (f: Feature) => setOn((s) => ({ ...s, [f]: !s[f] }));

  return (
    <>
      <div className="flex justify-center px-4 pt-8 pb-6">
        <div className="flex w-full max-w-[384px] flex-col gap-3">
          <div className="h-[420px] overflow-hidden rounded-2xl border bg-card p-2">
            <ConversationList
              conversations={list}
              activeId={active}
              now={NOW}
              onSelect={setActive}
              search={on.search}
              onPin={on.pin ? (id, pinned) => setList((l) => l.map((c) => (c.id === id ? { ...c, pinned } : c))) : undefined}
              onRename={on.rename ? (id, t) => setList((l) => l.map((c) => (c.id === id ? { ...c, title: t } : c))) : undefined}
              onDelete={
                on.delete
                  ? (c) => {
                      if (c.id === active) setActive(nextAfterDelete(list, c.id));
                      setList((l) => l.filter((x) => x.id !== c.id));
                    }
                  : undefined
              }
              className="h-full"
            />
          </div>
          <p className="text-[12.5px] leading-[18px] text-muted-foreground">Tab into the list, then use the arrow keys. F2 renames, Delete removes.</p>
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-1.5">
          {(["search", "pin", "rename", "delete"] as const).map((f) => (
            <Button
              key={f}
              variant="secondary"
              size="sm"
              aria-pressed={on[f]}
              icon={on[f] ? <Check /> : undefined}
              className={on[f] ? PRESSED : UNPRESSED}
              onClick={() => toggle(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </Button>
          ))}
        </div>
      </ExamplePanel>
    </>
  );
}
