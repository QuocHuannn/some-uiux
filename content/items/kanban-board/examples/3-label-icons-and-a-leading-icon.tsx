"use client";

import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";
import { DoingIcon, DoneIcon, TodoIcon } from "./2-status-icons";

export const title = "Label icons and a leading icon";

/** Priority bars: filled bars in currentColor, the rest faint. */
function Bars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1 + i * 3.75} y={8 - i * 3} width="2.5" height={3 + i * 3} rx="0.75" fill="currentColor" opacity={i < level ? 1 : 0.3} />
      ))}
    </svg>
  );
}

const HIGH = { text: "High", tone: "danger", icon: <Bars level={3} /> } as const;
const MEDIUM = { text: "Medium", tone: "warning", icon: <Bars level={2} /> } as const;
const LOW = { text: "Low", tone: "neutral", icon: <Bars level={1} /> } as const;

const COLUMNS: KanbanColumn[] = [
  { id: "todo", title: "To do", icon: <TodoIcon /> },
  { id: "doing", title: "In progress", icon: <DoingIcon />, limit: 3 },
  { id: "done", title: "Done", icon: <DoneIcon /> },
];

const PEOPLE: KanbanPerson[] = [
  { id: "priya", name: "Priya Nair" },
  { id: "jonas", name: "Jonas Weber" },
  { id: "mai", name: "Mai Tran", avatar: "/demo/avatars/linh-tran.svg" },
];

const CARDS: KanbanCard[] = [
  { id: "p1", column: "todo", leading: <TodoIcon />, key: "INV-221", title: "Block a refund larger than the charge", labels: [HIGH], assignee: "priya" },
  { id: "p2", column: "todo", leading: <TodoIcon />, key: "INV-224", title: "Remember the last export format", labels: [LOW] },
  { id: "p3", column: "doing", leading: <DoingIcon />, key: "INV-219", title: "Send the invoice again from its page", labels: [MEDIUM], assignee: "jonas" },
  { id: "p4", column: "done", leading: <DoneIcon />, key: "INV-210", title: "Currency on every total line", labels: [MEDIUM], assignee: "mai" },
];

export default function Example() {
  return <KanbanBoard title="Invoicing" columns={COLUMNS} people={PEOPLE} defaultCards={CARDS} className="h-[380px]" />;
}
