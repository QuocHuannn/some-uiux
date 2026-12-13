"use client";

import { TodoList, type TodoItem } from "@/components/ui/some-uiux/todo-list/todo-list";

export const title = "Collapsed and empty";

const ITEMS: TodoItem[] = [
  { id: "a", text: "Profile the slow dashboard query", status: "done" },
  { id: "b", text: "Add an index on runs (team_id, started_at)", activeText: "Adding an index on runs (team_id, started_at)", status: "active" },
  { id: "c", text: "Compare p95 before and after", status: "pending" },
];

export default function CollapsedAndEmptyExample() {
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-4 py-4">
      <TodoList title="Speed up the dashboard" items={ITEMS} defaultOpen={false} />
      <TodoList items={[]} empty="The agent has not planned anything yet." />
    </div>
  );
}
