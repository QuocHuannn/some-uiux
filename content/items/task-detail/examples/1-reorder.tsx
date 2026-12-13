"use client";

import { useState } from "react";
import { TaskDrawer, type DrawerSubtask } from "@/components/ui/some-uiux/blocks/kanban/task-drawer";

export const title = "Reorder by drag or keyboard";

const CRITERIA: DrawerSubtask[] = [
  { id: "c1", title: "A CSV with a header row maps its columns on its own", done: true },
  { id: "c2", title: "Rows with the same email merge into one contact", done: true },
  { id: "c3", title: "A row with no email is skipped and listed in the summary", done: false },
  { id: "c4", title: "Imports of 10,000 rows finish in under a minute", done: false },
  { id: "c5", title: "Undo removes every contact the import added", done: false },
];

export default function Example() {
  const [items, setItems] = useState(CRITERIA);
  const [calls, setCalls] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-[390px] overflow-y-auto overscroll-contain rounded-xl bg-background px-5 pb-6 shadow-[0_0_0_1px_var(--border)] sm:px-8">
        <TaskDrawer
          keyText="CRM-88"
          project="Contacts"
          title="Import contacts from a CSV"
          subtasks={items}
          subtaskNoun={{ plural: "Acceptance criteria", singular: "criterion" }}
          onSubtasksReorder={(next) => {
            setItems(next);
            setCalls((n) => n + 1);
          }}
          onCopyLink={() => void navigator.clipboard?.writeText("https://example.com/tasks/CRM-88").catch(() => {})}
        />
      </div>
      <p className="text-[12.5px] text-muted-foreground tabular-nums">onSubtasksReorder called {calls} {calls === 1 ? "time" : "times"}</p>
    </div>
  );
}
