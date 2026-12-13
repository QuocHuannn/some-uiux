"use client";

import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";

export const title = "Status icons";

/** Status rings drawn in currentColor, tinted per status. */
export const TodoIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);
export const DoingIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-sky-600 dark:text-sky-400">
    <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
    <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="currentColor" />
  </svg>
);
export const DoneIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-emerald-600 dark:text-emerald-400">
    <circle cx="7" cy="7" r="6" fill="currentColor" />
    <path d="m4.4 7.1 1.8 1.8 3.4-3.6" stroke="var(--card, #fff)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const COLUMNS: KanbanColumn[] = [
  { id: "todo", title: "To do", icon: <TodoIcon /> },
  { id: "doing", title: "In progress", icon: <DoingIcon />, limit: 3 },
  { id: "done", title: "Done", icon: <DoneIcon /> },
];

const PEOPLE: KanbanPerson[] = [
  { id: "jonas", name: "Jonas Weber", avatar: "/demo/avatars/jonas-berg.svg" },
  { id: "mai", name: "Mai Tran" },
  { id: "builder", name: "Builder agent", kind: "agent", model: "Atlas 5" },
];

const CARDS: KanbanCard[] = [
  { id: "s1", column: "todo", key: "INV-212", title: "Credit notes for partial refunds", labels: ["API"], assignee: "jonas" },
  { id: "s2", column: "todo", key: "INV-215", title: "Show tax ID on the PDF", labels: ["Tax"] },
  { id: "s3", column: "doing", key: "INV-208", title: "Retry failed card charges once", labels: ["API"], state: "busy", progress: 0.62, assignee: "builder" },
  { id: "s4", column: "done", key: "INV-201", title: "Due date picker on the invoice form", labels: ["UI"], assignee: "mai" },
];

export default function Example() {
  return <KanbanBoard title="Invoicing" columns={COLUMNS} people={PEOPLE} defaultCards={CARDS} className="h-[380px]" />;
}
