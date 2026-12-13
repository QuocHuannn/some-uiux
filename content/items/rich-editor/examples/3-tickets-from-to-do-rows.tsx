"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { IssueChip } from "@/components/ui/some-uiux/issue-chip";
import { RichEditor, type RichTaskRow } from "@/components/ui/some-uiux/rich-editor/rich-editor";

export const title = "Tickets from to-do rows";

const DOC = `## Launch checklist

- [x] Freeze the release branch
- [ ] Write the status page note
- [ ] Check the rollback runbook with the on-call
- [ ] `;

export default function Example() {
  const [md, setMd] = useState(DOC);
  const [tickets, setTickets] = useState<Record<string, { id: string; done: boolean }>>({ "Freeze the release branch": { id: "OPS-138", done: true } });
  const [next, setNext] = useState(139);
  const make = (row: RichTaskRow) => {
    if (!row.text.trim() || tickets[row.text]) return false;
    setTickets((t) => ({ ...t, [row.text]: { id: `OPS-${next}`, done: row.checked } }));
    setNext((n) => n + 1);
    return true;
  };
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3">
      <RichEditor
        defaultValue={DOC}
        footer={false}
        minHeight="0"
        onChange={(v) => setMd(v as string)}
        renderTaskTrailing={(row) => {
          const t = tickets[row.text];
          if (t) return <IssueChip issue={{ id: t.id, status: row.checked ? "done" : "todo", statusLabel: row.checked ? "Done" : "Todo", title: row.checked ? "Done" : "Todo" }} size="md" />;
          return row.active && row.text.trim() ? (
            <Button size="xs" variant="ghost" onMouseDown={(e) => e.preventDefault()} onClick={() => make(row)}>
              Make a ticket
            </Button>
          ) : null;
        }}
        onTaskModEnter={(row) => make(row)}
      />
      <p className="px-0.5 text-[12.5px] text-muted-foreground">Put the caret in a row and press ⌘↵ (Ctrl+Enter), or use Make a ticket. The Markdown below never changes for it.</p>
      <pre tabIndex={0} aria-label="Markdown" className="whitespace-pre-wrap rounded-xl bg-muted/60 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
        {md}
      </pre>
    </div>
  );
}
