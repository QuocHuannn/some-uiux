"use client";

import { useState } from "react";
import { ApproveAnExpenseReportFlow, type ApproveAnExpenseReportStage } from "@/components/ui/some-uiux/flows/approve-an-expense-report";
import type { ExpenseReportData, PolicySuggestion, ReportItem } from "@/components/ui/some-uiux/blocks/expense/expense-report";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const ITEMS: ReportItem[] = [
  { id: "hotel", merchant: "Harbor & Vale Hotels", date: "2026-11-30", amount: 486, category: "travel", note: "2 nights", receipt: true },
  { id: "air", merchant: "Skyway Air", date: "2026-11-30", amount: 612.3, category: "travel", note: "Porto to Lisbon", receipt: true },
  { id: "dinner", merchant: "Tasca do Rio", date: "2026-12-01", amount: 68, category: "meals", note: "dinner for 1", receipt: true },
  { id: "taxi", merchant: "Northline Taxi", date: "2026-12-02", amount: 38.5, category: "transport", note: "airport", receipt: false },
  { id: "summit", merchant: "Formwork Summit", date: "2026-12-01", amount: 350, category: "office", note: "conference pass", receipt: true },
];

const REASON = "The client meeting ran late and the hotel kitchen was closed.";

const DRAFT: ExpenseReportData = {
  title: "Lisbon offsite",
  period: "Nov 30 to Dec 2",
  employee: "Mara Ilic",
  status: "draft",
  items: ITEMS,
  comments: [{ id: "c1", author: "Mara Ilic", at: "Dec 3, 9:12 AM", text: "The taxi receipt came by email; it is attached to the row." }],
};

/** The draft with both fixes in: the dinner has its reason and the taxi its receipt. */
const FIXED: ReportItem[] = ITEMS.map((i) => (i.id === "dinner" ? { ...i, reason: REASON } : i.id === "taxi" ? { ...i, receipt: true } : i));

const SUGGESTION: PolicySuggestion = {
  title: "Approve 4 items, return the dinner",
  detail: "The dinner is $18 over the $50 meal limit. Mara gave a reason; the policy has no exception for late meetings.",
  items: ["dinner"],
};

const STAGES: ApproveAnExpenseReportStage[] = ["draft", "submitted", "review", "approved"];

/** The report as the host holds it when the journey opens at `at`. */
function opening(at: ApproveAnExpenseReportStage): ExpenseReportData {
  if (at === "draft") return DRAFT;
  if (at === "approved") return { ...DRAFT, status: "approved", items: FIXED.map((i) => (i.id === "dinner" ? { ...i, returned: true } : i)) };
  return { ...DRAFT, status: "submitted", items: FIXED };
}

/** The journey opened at `start` (0 draft, 1 submit, 2 review, 3 approved), then live from there. */
export function ApproveAnExpenseReportDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(3, Math.max(0, start))]!;
  const [run, setRun] = useState(0);
  const [report, setReport] = useState(() => opening(at));
  const patch = (id: string, change: Partial<ReportItem>) => setReport((r) => ({ ...r, items: r.items.map((i) => (i.id === id ? { ...i, ...change } : i)) }));

  const restart = () => {
    setReport(opening(at));
    setRun((r) => r + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:py-10">
        <ApproveAnExpenseReportFlow
          key={run}
          defaultStage={at}
          report={report}
          suggestion={SUGGESTION}
          reviewer="Jonah Prieto"
          onReason={(id, reason) => patch(id, { reason })}
          onAttachReceipt={(id) => patch(id, { receipt: true })}
          onSubmit={() =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setReport((r) => ({ ...r, status: "submitted" }));
                resolve();
              }, 800),
            )
          }
          onDecision={({ decision, returned }) =>
            setReport((r) => ({ ...r, status: decision === "approved" ? "approved" : "denied", items: r.items.map((i) => ({ ...i, returned: returned.some((x) => x.id === i.id) })) }))
          }
          onComment={() => undefined}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
