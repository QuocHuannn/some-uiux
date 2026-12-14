"use client";
/** @flow slug="approve-an-expense-report" */

/**
 * Approve an expense report: the employee fixes what the policy check flagged and submits (Expense Report, employee
 * side), the manager returns items and decides with the policy agent's suggestion (Expense Report, manager side), and
 * the employee sees the outcome with the decision on record (Approval Prompt). Wire `onReason` and `onAttachReceipt`
 * to save the fixes, `onSubmit` to send the report, and `onDecision` to approve the kept items for payroll.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/approve-an-expense-report
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { ExpenseReport, type ExpenseReportData, type PolicySuggestion, type ReportComment, type ReportDecision, type ReportItem, type ReportPolicy, type ReportStatus } from "@/components/ui/some-uiux/blocks/expense/expense-report";
import type { ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";

export type ApproveAnExpenseReportStage = "draft" | "submitted" | "review" | "approved";

export interface ApproveAnExpenseReportFlowProps {
  /** The report as the employee drafted it. Feed fixes and the outcome back as they land; the flow shows them at once. */
  report: ExpenseReportData;
  /** Default $50 meals, receipts over $25. */
  policy?: Partial<ReportPolicy>;
  /** The employee's reason for an item over the meal limit. */
  onReason?: (id: string, reason: string) => void;
  /** A receipt was attached to an item. */
  onAttachReceipt?: (id: string) => void;
  /** Shows Add expense under the draft's items. */
  onAddItem?: () => void;
  /** Send the report to the manager. The flow moves on once it resolves. */
  onSubmit?: () => void | Promise<void>;
  /** The policy agent's proposal for the manager; its items start out returned. */
  suggestion?: PolicySuggestion;
  /** Who wrote the suggestion. Default "Policy agent". */
  agent?: Actor;
  /** The manager approved or denied: the kept items, the returned ones and their total. */
  onDecision?: (d: ReportDecision) => void;
  /** A comment from the manager's side. It stays on the report the employee sees after. */
  onComment?: (text: string) => void;
  /** Whose name the manager's comments carry on the employee's side. Default "Your manager". */
  reviewer?: string;
  /** What the employee reads once approved. Default "Reimbursement goes out with the next payroll." */
  payout?: ReactNode;
  categories?: ExpenseCategory[];
  /** Default "USD". */
  currency?: string;
  /** Default "en-US". */
  locale?: string;
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: ApproveAnExpenseReportStage;
  /** Default: from the report's status (draft, submitted, or decided). */
  defaultStage?: ApproveAnExpenseReportStage;
  onStageChange?: (stage: ApproveAnExpenseReportStage) => void;
  className?: string;
}

const DEFAULT_AGENT: Actor = { id: "policy", type: "agent", label: "Policy agent" };

/** The manager's answer as the flow keeps it, so the employee's side reads it before the host sends the report back. */
interface Outcome {
  decision: ApprovalDecision;
  returned: string[];
  at: number;
}

/** Fix the flagged items, submit, let the manager approve or return, and see the outcome. */
export function ApproveAnExpenseReportFlow({
  report,
  policy,
  onReason,
  onAttachReceipt,
  onAddItem,
  onSubmit,
  suggestion,
  agent = DEFAULT_AGENT,
  onDecision,
  onComment,
  reviewer = "Your manager",
  payout = "Reimbursement goes out with the next payroll.",
  categories,
  currency = "USD",
  locale = "en-US",
  stage: stageProp,
  defaultStage,
  onStageChange,
  className,
}: ApproveAnExpenseReportFlowProps) {
  const [own, setOwn] = useState<ApproveAnExpenseReportStage>(defaultStage ?? (report.status === "draft" ? "draft" : report.status === "submitted" ? "submitted" : "approved"));
  const stage = stageProp ?? own;
  const go = (s: ApproveAnExpenseReportStage) => {
    setOwn(s);
    onStageChange?.(s);
  };

  // Fixes, the manager's comments and the decision, shown at once and carried from one side to the other.
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [receipts, setReceipts] = useState<string[]>([]);
  const [comments, setComments] = useState<ReportComment[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [opened, setOpened] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // The decision row reads the clock, so it is drawn after mount rather than on the server.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setOpened(Date.now());
  }, []);
  const hydrated = opened !== null;

  const fixed: ReportItem[] = report.items.map((i) => ({
    ...i,
    reason: reasons[i.id] ?? i.reason,
    receipt: i.receipt === false && receipts.includes(i.id) ? true : i.receipt,
    returned: outcome ? outcome.returned.includes(i.id) : i.returned,
  }));
  const sent: ReportStatus = report.status === "draft" ? "submitted" : report.status;
  const decided: ReportStatus = outcome ? (outcome.decision === "approved" ? "approved" : "denied") : sent === "submitted" ? "approved" : sent;
  const common = { policy, categories, currency, locale };

  if (stage === "draft") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <ExpenseReport
          {...common}
          report={{ ...report, status: "draft", items: fixed }}
          onReason={(id, reason) => {
            setReasons((r) => ({ ...r, [id]: reason }));
            onReason?.(id, reason);
          }}
          onAttachReceipt={(id) => {
            setReceipts((r) => [...r, id]);
            onAttachReceipt?.(id);
          }}
          onAddItem={onAddItem}
          onSubmit={async () => {
            await onSubmit?.();
            go("submitted");
          }}
        />
      </div>
    );
  }

  if (stage === "submitted") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <ExpenseReport {...common} report={{ ...report, status: "submitted", items: fixed.map((i) => ({ ...i, returned: false })) }} />
        <p role="status" className="rounded-xl bg-muted px-3.5 py-2.5 text-[13px]">
          Submitted. Your manager has it now.
        </p>
        <Button variant="secondary" className="self-start" onClick={() => go("review")}>
          Open the manager&apos;s view
        </Button>
      </div>
    );
  }

  if (stage === "review") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <ExpenseReport
          {...common}
          view="manager"
          report={{ ...report, status: "submitted", items: fixed.map((i) => ({ ...i, returned: false })) }}
          suggestion={suggestion}
          agent={agent}
          onComment={(text) => {
            setComments((c) => [...c, { id: `flow-c${c.length}`, author: reviewer, at: "Just now", text }]);
            onComment?.(text);
          }}
          onDecision={(d) => {
            setOutcome({ decision: d.decision, returned: d.returned.map((i) => i.id), at: Date.now() });
            onDecision?.(d);
            // A beat on the decided card, then the employee's side.
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            clearTimeout(timer.current);
            timer.current = setTimeout(() => go("approved"), reduce ? 0 : 900);
          }}
        />
      </div>
    );
  }

  const kept = fixed.filter((i) => !i.returned);
  const total = Math.round(kept.reduce((s, i) => s + i.amount, 0) * 100) / 100;
  const amount = new Intl.NumberFormat(locale, { style: "currency", currency }).format(total);
  const denied = decided === "denied";
  const record: Approval = {
    id: "report",
    actor: agent.id,
    title: `${amount} for ${report.employee}`,
    requestedAt: outcome?.at ?? opened ?? 0,
    decision: denied ? "denied" : "approved",
    decidedAt: outcome?.at ?? opened ?? 0,
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <ExpenseReport {...common} report={{ ...report, status: decided, items: fixed, comments: [...(report.comments ?? []), ...comments] }} />
      <p role="status" className="rounded-xl bg-muted px-3.5 py-2.5 text-[13px]">
        {denied ? "Denied. The report is back with you to fix and send again." : decided === "paid" ? "Paid." : <>Approved. {payout}</>}
      </p>
      {hydrated && <ApprovalPrompt approvals={[record]} actors={[agent]} history={1} live={false} labels={{ region: "Decision" }} />}
    </div>
  );
}

export default ApproveAnExpenseReportFlow;
