"use client";

import { useState } from "react";
import { SwipeActions, SwipeActionsRow } from "@/components/ui/some-uiux/swipe-actions/swipe-actions";

export const title = "One side, no full swipe";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Clock = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3l2 1.5" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

interface Task {
  id: string;
  title: string;
  due: string;
  snoozed?: boolean;
}

const TASKS: Task[] = [
  { id: "t1", title: "Review the agent’s draft replies for the enterprise accounts before they go out", due: "today" },
  { id: "t2", title: "Rotate the staging API key", due: "tomorrow" },
  { id: "t3", title: "Tag 40 traces for the hallucination eval", due: "Friday" },
];

export default function OneSideExample() {
  const [tasks, setTasks] = useState(TASKS);
  return (
    <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-6">
      <SwipeActions label="Tasks">
        {tasks.map((t) => (
          <SwipeActionsRow
            key={t.id}
            label={t.title}
            fullSwipe={false}
            trailing={[
              { label: t.snoozed ? "Unsnooze" : "Snooze", icon: <Clock />, keepRow: true, onSelect: () => setTasks((l) => l.map((x) => (x.id === t.id ? { ...x, snoozed: !x.snoozed } : x))) },
              { label: "Done", icon: <Check />, tone: "accent", onSelect: () => setTasks((l) => l.filter((x) => x.id !== t.id)) },
            ]}
          >
            <p className="line-clamp-2 text-[13.5px] font-medium">{t.title}</p>
            <p className="text-[12px] text-muted-foreground">{t.snoozed ? `Snoozed · was due ${t.due}` : `Due ${t.due}`}</p>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
      <p className="px-1 text-[12.5px] text-muted-foreground" aria-live="polite">
        {tasks.length ? "Swipe left to reveal Snooze and Done; a long swipe only opens the row." : "All done."}
      </p>
    </div>
  );
}
