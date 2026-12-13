"use client";

import { TodoList, type TodoItem } from "@/components/ui/some-uiux/todo-list/todo-list";

export const title = "Failed, cancelled and folded";

const ITEMS: TodoItem[] = [
  { id: "1", text: "Find every call to the old rate limiter", status: "done" },
  { id: "2", text: "Move the limiter behind the gateway interface", status: "done" },
  { id: "3", text: "Migrate the per-team quotas table", status: "failed", reason: "Migration 0042 timed out after 30 s on the staging copy (1.2 M rows). Needs a batched backfill." },
  { id: "4", text: "Write a batched backfill for the quotas table, 10 000 rows at a time, resumable from the last id it wrote", activeText: "Writing a batched backfill for the quotas table", status: "active", description: "scripts/backfill-quotas.ts" },
  { id: "5", text: "Drop the old limiter middleware", status: "pending" },
  { id: "6", text: "Update the gateway docs", status: "pending" },
  { id: "7", text: "Load-test 2 000 requests per second", status: "pending" },
  { id: "8", text: "Ask for a review", status: "pending" },
  { id: "9", text: "Keep the old limiter behind a flag", status: "cancelled", reason: "Not needed: the gateway has its own kill switch." },
];

export default function FailedAndFoldedExample() {
  return (
    <div className="mx-auto w-full max-w-[460px] py-4">
      <TodoList title="Rate limiter migration" items={ITEMS} revision={3} maxVisible={4} defaultDoneOpen />
    </div>
  );
}
