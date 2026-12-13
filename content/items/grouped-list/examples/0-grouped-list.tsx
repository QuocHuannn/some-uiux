"use client";

import { useState, type ReactNode } from "react";
import { GroupedList, placeItem, type GroupedGroup, type GroupedItem } from "@/components/ui/some-uiux/grouped-list/grouped-list";
import { PriorityBars, type Priority } from "@/components/ui/some-uiux/priority-bars";

export const title = "Grouped List";

export type Status = "progress" | "todo" | "backlog" | "done";
export interface Issue extends GroupedItem {
  code: string;
  name: string;
  priority: Priority;
  status: Status;
  tag: string;
  who: string;
  due: string;
}

const ring = { viewBox: "0 0 14 14", width: 14, height: 14, fill: "none", role: "img" } as const;
export function StatusIcon({ status }: { status: Status }) {
  if (status === "progress")
    return (
      <svg {...ring} aria-label="In progress" className="shrink-0 text-amber-500">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
      </svg>
    );
  if (status === "done")
    return (
      <svg {...ring} aria-label="Done" className="shrink-0 text-emerald-500">
        <circle cx="7" cy="7" r="6" fill="currentColor" />
        <path d="M4.3 7.2l1.9 1.9 3.5-3.9" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg {...ring} aria-label={status === "todo" ? "Todo" : "Backlog"} className="shrink-0 text-muted-foreground">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray={status === "backlog" ? "2.2 2.2" : undefined} />
    </svg>
  );
}

export const GROUP_ICON: Record<Status, ReactNode> = {
  progress: <StatusIcon status="progress" />,
  todo: <StatusIcon status="todo" />,
  backlog: <StatusIcon status="backlog" />,
  done: <StatusIcon status="done" />,
};

export function IssueRow({ item }: { item: Issue }) {
  return (
    <>
      <span className="flex shrink-0 items-center gap-2.5">
        <PriorityBars priority={item.priority} />
        <span className="w-14 font-mono text-[12px] leading-[18px] text-muted-foreground">{item.code}</span>
        <StatusIcon status={item.status} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[13.5px] text-foreground">{item.name}</span>
      <span className="flex shrink-0 items-center gap-2.5">
        <span className="rounded-full border border-border px-1.5 py-px text-[11px] leading-[16.5px] text-muted-foreground">{item.tag}</span>
        <span className="grid size-5 place-items-center rounded-full bg-muted text-[9.5px] font-medium text-muted-foreground">{item.who}</span>
        <span className="w-12 text-right text-[12px] leading-[18px] text-muted-foreground tabular-nums">{item.due}</span>
      </span>
    </>
  );
}

const issue = (n: number, name: string, priority: Priority, status: Status, tag: string, who: string, due: string): Issue => ({ id: `KT-${n}`, code: `KT-${n}`, name, priority, status, tag, who, due });

const GROUPS: GroupedGroup<Issue>[] = [
  {
    id: "progress",
    label: "In progress",
    icon: GROUP_ICON.progress,
    items: [
      issue(100, "Fix seat limits", "low", "progress", "Billing", "MN", "Nov 6"),
      issue(105, "Wire usage meter", "medium", "progress", "Growth", "LK", "Nov 8"),
      issue(110, "Split mobile nav", "low", "progress", "Billing", "MN", "Nov 16"),
      issue(112, "Guard api key rotation", "urgent", "progress", "API", "MN", "Nov 18"),
    ],
  },
  {
    id: "todo",
    label: "Todo",
    icon: GROUP_ICON.todo,
    items: [
      issue(101, "Add dark mode contrast", "none", "todo", "Design", "MN", "Nov 23"),
      issue(103, "Rename sign-in redirect", "low", "todo", "Growth", "DP", "Nov 1"),
      issue(108, "Audit api key rotation", "medium", "todo", "Growth", "VH", "Nov 1"),
      issue(113, "Cache run timeline", "none", "todo", "Bug", "DP", "Nov 1"),
    ],
  },
  {
    id: "backlog",
    label: "Backlog",
    icon: GROUP_ICON.backlog,
    items: [
      issue(115, "Trim empty states", "none", "backlog", "Design", "LK", "Nov 27"),
      issue(118, "Export usage as CSV", "low", "backlog", "Growth", "SR", "Dec 2"),
      issue(121, "Rework onboarding copy", "none", "backlog", "Docs", "TA", "Dec 4"),
    ],
  },
  {
    id: "done",
    label: "Done",
    icon: GROUP_ICON.done,
    items: [
      issue(96, "Ship the status page", "high", "done", "API", "MN", "Oct 30"),
      issue(97, "Fix drawer focus trap", "medium", "done", "Design", "VH", "Nov 2"),
      issue(99, "Add webhook retries", "low", "done", "Bug", "DP", "Nov 3"),
    ],
  },
];

export const caption = "text-[13px] leading-[19.5px] text-muted-foreground";

export default function GroupedListExample() {
  const [selected, setSelected] = useState<string | undefined>();
  const [groups, setGroups] = useState(GROUPS);
  return (
    <div>
      <GroupedList
        groups={groups}
        height={418}
        label="Issues"
        selectedId={selected}
        onSelect={(item) => setSelected(item.id)}
        onAdd={(groupId) =>
          setGroups((all) =>
            all.map((g) => {
              if (g.id !== groupId) return g;
              const n = 130 + g.items.length;
              return { ...g, items: [...g.items, issue(n, "New task", "none", groupId as Status, "Bug", "MN", "Nov 30")] };
            }),
          )
        }
        onReorder={({ item, to, index }) => setGroups((all) => placeItem(all, item.id, to, index))}
        renderRow={(item) => <IssueRow item={item} />}
      />
      <p className={`mt-2 ${caption}`}>Select a row to open it in a drawer. Drag a row by its grip, or focus it and press Space, to reorder.</p>
    </div>
  );
}
