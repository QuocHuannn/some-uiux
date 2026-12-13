"use client";

import { useState } from "react";
import { KanbanBoard, type KanbanCard, type KanbanColumn, type KanbanPerson } from "@/components/ui/some-uiux/blocks/kanban/kanban-board";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Fixed column width";

const ALL: KanbanColumn[] = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress", limit: 3 },
  { id: "review", title: "In review", limit: 4 },
  { id: "done", title: "Done" },
];

const PEOPLE: KanbanPerson[] = [
  { id: "mai", name: "Mai Tran", avatar: "/demo/avatars/linh-tran.svg" },
  { id: "jonas", name: "Jonas Weber" },
  { id: "priya", name: "Priya Nair" },
  { id: "builder", name: "Builder agent", kind: "agent", model: "Atlas 5" },
];

const CARDS: KanbanCard[] = [
  { id: "f1", column: "backlog", key: "INV-230", title: "Export invoices as a ZIP of PDFs", labels: ["API"] },
  { id: "f2", column: "todo", key: "INV-231", title: "Late fee after 30 days, capped at 5%", labels: ["Tax"], assignee: "jonas" },
  { id: "f3", column: "todo", key: "INV-233", title: "Remind the payer 3 days before the due date", labels: ["UI"], assignee: "mai" },
  { id: "f4", column: "doing", key: "INV-227", title: "Split a payment across two invoices", labels: ["API"], checklist: { done: 2, total: 5 }, assignee: "priya" },
  { id: "f5", column: "review", key: "INV-225", title: "Show the exchange rate used on each line", labels: ["UI"], state: "busy", progress: 0.4, assignee: "builder" },
  { id: "f6", column: "done", key: "INV-220", title: "Archive paid invoices after a year", labels: ["Infra"], assignee: "mai" },
];

export default function Example() {
  const [width, setWidth] = useState("fixed");
  const [count, setCount] = useState("5");
  const columns = count === "3" ? ALL.filter((c) => c.id !== "backlog" && c.id !== "review") : ALL;
  return (
    <div>
      <KanbanBoard
        title="Billing"
        columns={columns}
        people={PEOPLE}
        defaultCards={CARDS}
        columnWidth={width === "fixed" ? 280 : undefined}
        className="h-[380px]"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl
              size="sm"
              aria-label="Width"
              value={width}
              onValueChange={setWidth}
              options={[
                { value: "fixed", label: "280px" },
                { value: "shared", label: "Shared" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Columns">
            <SegmentedControl
              size="sm"
              aria-label="Columns"
              value={count}
              onValueChange={setCount}
              options={[
                { value: "3", label: "3" },
                { value: "5", label: "5" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
