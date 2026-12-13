"use client";

import { useState } from "react";
import { ExpenseReport, type ExpenseReportData, type PolicySuggestion } from "@/components/ui/some-uiux/blocks/expense/expense-report";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Expense Report";

const ITEMS = [
  { id: "hotel", merchant: "Harbor & Vale Hotels", date: "2026-11-30", amount: 486, category: "travel", note: "2 nights", receipt: true },
  { id: "air", merchant: "Skyway Air", date: "2026-11-30", amount: 612.3, category: "travel", note: "Porto to Lisbon", receipt: true },
  { id: "dinner", merchant: "Tasca do Rio", date: "2026-12-01", amount: 68, category: "meals", note: "dinner for 1", receipt: true },
  { id: "taxi", merchant: "Northline Taxi", date: "2026-12-02", amount: 38.5, category: "transport", note: "airport", receipt: false },
  { id: "summit", merchant: "Formwork Summit", date: "2026-12-01", amount: 350, category: "office", note: "conference pass", receipt: true },
];

const MANAGER: ExpenseReportData = {
  title: "Lisbon offsite",
  period: "Nov 30 to Dec 2",
  employee: "Mara Ilic",
  status: "submitted",
  items: ITEMS.map((i) => (i.id === "dinner" ? { ...i, reason: "The client meeting ran late and the hotel kitchen was closed." } : i)),
  comments: [{ id: "c1", author: "Mara Ilic", at: "Dec 3, 9:12 AM", text: "The taxi driver only took cash and had no receipt pad. Happy to cover it myself if needed." }],
};

const EMPLOYEE: ExpenseReportData = { title: "Lisbon offsite", period: "Nov 30 to Dec 2", employee: "Mara Ilic", status: "draft", items: ITEMS };

const SUGGESTION: PolicySuggestion = {
  title: "Approve 4 items, return the taxi",
  detail: "The dinner is $18 over the limit; Mara says the client ran late. The taxi has no receipt.",
  items: ["taxi"],
};

type View = "manager" | "employee";

export default function Example() {
  const [view, setView] = useState<View>("manager");
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[920px]">
        <ExpenseReport
          key={run}
          view={view}
          report={view === "manager" ? MANAGER : EMPLOYEE}
          suggestion={SUGGESTION}
          onAddItem={() => undefined}
          onSubmit={() => new Promise<void>((resolve) => setTimeout(resolve, 900))}
          onComment={() => undefined}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl
              aria-label="View"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as View)}
              options={[
                { value: "manager", label: "Manager" },
                { value: "employee", label: "Employee" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setView("manager");
                setRun((r) => r + 1);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
