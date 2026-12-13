"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { IssueChip } from "@/components/ui/some-uiux/issue-chip";
import { Popover } from "@/components/ui/some-uiux/popover";
import { IssueComposerForm, cleanDraft, emptyDraft, type IssueDraft } from "@/components/ui/some-uiux/issue-composer/issue-composer";

export const title = "In a popover: an action item to an issue";

interface Item {
  id: string;
  text: string;
  done: boolean;
  issue?: { id: string; title: string };
}
const ITEMS: Item[] = [
  { id: "a", text: "Bruno to share the refund numbers for November", done: false, issue: { id: "PAY-212", title: "November refund report" } },
  { id: "b", text: "Write the retry policy into the merchant docs", done: false },
  { id: "c", text: "Ask risk about raising the payout cap for verified merchants", done: false },
];

function Row({ item, onIssue, onToggle, next }: { item: Item; onIssue: (i: { id: string; title: string }) => void; onToggle: () => void; next: number }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<IssueDraft>(() => emptyDraft({ title: item.text, project: "PAY" }));
  const submit = () => {
    const d = cleanDraft(draft);
    if (!d.title) return;
    onIssue({ id: `PAY-${next}`, title: d.title });
    setOpen(false);
  };
  return (
    <li data-issue-row className="flex min-h-11 items-center gap-3 border-b border-border/70 py-2 last:border-b-0">
      <input type="checkbox" checked={item.done} onChange={onToggle} aria-label={item.text} className="size-3.5 flex-none accent-foreground" />
      <span className={item.done ? "min-w-0 flex-1 text-[13.5px] text-muted-foreground line-through" : "min-w-0 flex-1 text-[13.5px]"}>{item.text}</span>
      <div className="flex-none">
        {item.issue ? (
          <IssueChip issue={{ id: item.issue.id, title: item.issue.title, status: "done" }} />
        ) : (
          <Popover open={open} onOpenChange={setOpen} align="end" aria-label="Create issue" className="w-[360px] p-3.5" trigger={<IssueChip onCreate={() => setOpen(true)} shortcut="⌘ Enter" active={open || undefined} />}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
            >
              <IssueComposerForm size="compact" value={draft} onChange={setDraft} onSubmit={submit} context="From Payments sync, Dec 1" fields={["status", "priority", "labels"]} labels={["refunds", "docs", "risk"]} />
              <div className="mt-3 flex justify-end gap-2">
                <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" type="submit">
                  Create issue
                </Button>
              </div>
            </form>
          </Popover>
        )}
      </div>
    </li>
  );
}

export default function Example() {
  const [items, setItems] = useState(ITEMS);
  const [next, setNext] = useState(216);
  return (
    <div className="w-full py-6 sm:pl-2">
    <div className="w-full max-w-[588px] rounded-2xl border bg-card px-5 pb-3 pt-4 shadow-xs">
      <p className="text-[12.5px] text-muted-foreground">Payments sync, Dec 1</p>
      <h3 className="mt-1.5 text-[14px] font-semibold">Action items</h3>
      <ul className="mt-2">
        {items.map((it) => (
          <Row
            key={it.id}
            item={it}
            next={next}
            onToggle={() => setItems((l) => l.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
            onIssue={(issue) => {
              setItems((l) => l.map((x) => (x.id === it.id ? { ...x, issue } : x)));
              setNext((n) => n + 1);
            }}
          />
        ))}
      </ul>
    </div>
    </div>
  );
}
