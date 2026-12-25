"use client";
/** @registry name="expense-report" type="block" title="Expense report" description="A trip's expenses from both sides. The employee sees a policy check (over the meal limit, no receipt) with the fix on the row, a reason sheet and a sticky total with Submit. The manager sees the policy agent's suggestion, returns single items, reads comments and approves what is left through an approval prompt, then the reimburse status." */

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { CategoryTile, categoryOf, DEFAULT_CATEGORIES, type ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import { AgentMark, BlockHeading, Glyph, useSheetSide } from "./expense-insight-parts";
import {
  DEFAULT_POLICY,
  flagSettled,
  money,
  policyFlags,
  reportTotals,
  shortDate,
  type ExpenseReportData,
  type ReportComment,
  type ReportFlag,
  type ReportItem,
  type ReportPolicy,
  type ReportStatus,
} from "./expense-insight-utils";

export { policyFlags, DEFAULT_POLICY } from "./expense-insight-utils";
export type { ExpenseReportData, ReportItem, ReportPolicy, ReportComment, ReportStatus } from "./expense-insight-utils";

/** What the policy agent proposes: a title, the reason and the ids of the items it would return. */
export interface PolicySuggestion {
  title: string;
  detail: string;
  items: string[];
}

export interface ReportDecision {
  decision: ApprovalDecision;
  /** The items that were kept. */
  approved: ReportItem[];
  /** The items that were returned. */
  returned: ReportItem[];
  /** What the kept items add up to. */
  total: number;
}

export interface ExpenseReportProps {
  report: ExpenseReportData;
  /** Whose side it shows. Default "employee". */
  view?: "employee" | "manager";
  /** Default $50 meals, receipts over $25. */
  policy?: Partial<ReportPolicy>;
  /** Employee: the reason for an item over the meal limit. */
  onReason?: (id: string, reason: string) => void;
  /** Employee: a receipt was attached to an item. */
  onAttachReceipt?: (id: string) => void;
  /** Employee: Add expense. */
  onAddItem?: () => void;
  /** Employee: the sticky Submit. It stays off while a fix is missing. */
  onSubmit?: () => void | Promise<void>;
  /** Manager: the agent's title, detail and the items it would return. They start out returned. */
  suggestion?: PolicySuggestion;
  /** Who wrote the suggestion, for the approval prompt. Default "Policy agent". */
  agent?: Actor;
  /** Manager: Approve or Deny. */
  onDecision?: (d: ReportDecision) => void;
  /** A comment box under the comments. */
  onComment?: (text: string) => void;
  categories?: ExpenseCategory[];
  /** Default "USD". */
  currency?: string;
  /** Default "en-US". */
  locale?: string;
  className?: string;
}

const DEFAULT_AGENT: Actor = { id: "policy", type: "agent", label: "Policy agent" };
const STEPS = ["Submitted", "Checked", "Approved", "Paid"];
/** The step that is current for each status; -1 shows no steps (a draft). */
const CURRENT: Record<ReportStatus, number> = { draft: -1, submitted: 1, approved: 2, denied: 2, paid: 3 };

/** A trip's expenses from both sides: the employee fixes what the policy flags, the manager returns items and decides. */
export function ExpenseReport({
  report,
  view = "employee",
  policy: policyProp,
  onReason,
  onAttachReceipt,
  onAddItem,
  onSubmit,
  suggestion,
  agent = DEFAULT_AGENT,
  onDecision,
  onComment,
  categories = DEFAULT_CATEGORIES,
  currency = "USD",
  locale = "en-US",
  className,
}: ExpenseReportProps) {
  const policy = useMemo<ReportPolicy>(() => ({ ...DEFAULT_POLICY, ...policyProp }), [policyProp]);
  const manager = view === "manager";
  const fmt = (n: number) => money(n, { currency, locale });
  const fmt0 = (n: number) => money(n, { currency, locale, digits: Number.isInteger(n) ? 0 : 2 });
  const side = useSheetSide();

  // What was chosen here, true for returned; the others are out when the report or the agent says so, also when that comes after mount.
  const [chosen, setChosen] = useState<Readonly<Record<string, boolean>>>({});
  const returned = useMemo(() => new Set(report.items.filter((i) => chosen[i.id] ?? (!!i.returned || !!suggestion?.items.includes(i.id))).map((i) => i.id)), [report.items, suggestion, chosen]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [receipts, setReceipts] = useState<Set<string>>(() => new Set());
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [decision, setDecision] = useState<{ approval: Approval } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [comments, setComments] = useState<ReportComment[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reasonText, setReasonText] = useState("");
  const [now, setNow] = useState<number | null>(null);
  // The approval card reads the clock, so it is drawn after mount rather than on the server.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
  }, []);
  const hydrated = now !== null;

  const shown = status ?? report.status;
  const decided = decision?.approval.decision;
  const locked = manager ? Boolean(decided) : shown !== "draft";

  // The items as the person sees them: a fix made in this block counts.
  const items = report.items.map((i) => ({ ...i, reason: reasons[i.id] ?? i.reason, receipt: i.receipt === false && receipts.has(i.id) ? true : i.receipt }));
  const flagged = items.map((i) => ({ item: i, flags: policyFlags(i, policy) }));
  const unsettled = flagged.filter(({ item, flags }) => flags.some((f) => !flagSettled(f, item))).length;
  const passing = flagged.filter(({ flags }) => flags.length === 0).length;
  const { kept, total, approved } = reportTotals(items, returned);
  const allComments = [...(report.comments ?? []), ...comments];

  const approvalTitle = `Approve ${fmt(approved)} for ${report.employee}`;
  const out = items.filter((i) => returned.has(i.id));
  const approvalDetail = `${kept.length} of ${items.length} items${out.length ? `, returning ${out.map((i) => `${i.merchant} (${fmt(i.amount)})`).join(", ")}` : ""}`;
  const approval: Approval = {
    id: "report",
    actor: agent.id,
    title: approvalTitle,
    detail: approvalDetail,
    requestedAt: now ?? 0,
    ...(decision?.approval ?? {}),
  };

  const decide = (a: Approval, d: ApprovalDecision) => {
    setDecision({ approval: answered(a, d) });
    setStatus(d === "approved" ? "approved" : "denied");
    onDecision?.({ decision: d, approved: kept, returned: out, total: approved });
  };

  const toggleReturn = (id: string) => setChosen((c) => ({ ...c, [id]: !returned.has(id) }));

  const submit = async () => {
    setSubmitting(true);
    try {
      await onSubmit?.();
      setStatus("submitted");
    } finally {
      setSubmitting(false);
    }
  };

  const addComment = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setComments((c) => [...c, { id: `c${c.length}`, author: "You", at: "Just now", text }]);
    setDraft("");
    onComment?.(text);
  };

  const current = CURRENT[shown];
  const reasonItem = reasonFor ? items.find((i) => i.id === reasonFor) : undefined;
  const reasonFlag = reasonItem ? policyFlags(reasonItem, policy).find((f) => f.kind === "meal") : undefined;
  const sub = manager ? `${report.employee} · ${fmt(total)}` : `${report.period}${shown === "draft" ? " · draft" : ""}`;

  return (
    <section aria-label={report.title} className={cn("@container flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-[13px] sm:p-5", className)}>
      <header className="flex flex-col gap-2 @2xl:flex-row @2xl:items-start @2xl:gap-3">
        <BlockHeading title={report.title} compact className="@2xl:flex-1">
          {sub}
        </BlockHeading>
        {current >= 0 && (
          <ol className="flex items-center gap-3 text-[12px]" aria-label="Report status">
            {STEPS.map((label, i) => {
              const state = i < current ? "done" : i === current ? "current" : "todo";
              const text = i === 2 && decided ? (decided === "denied" ? "Denied" : manager ? "You" : label) : i === 2 && shown === "denied" ? "Denied" : label;
              return (
                <li key={label} aria-current={state === "current" ? "step" : undefined} className={cn("flex items-center gap-1.5 font-medium", state === "todo" && "text-muted-foreground")}>
                  <span aria-hidden="true" className={cn("size-2 rounded-full", state === "done" ? "bg-emerald-500" : state === "current" ? (i === 2 && shown === "denied" ? "bg-red-500" : "bg-sky-500") : "bg-border")} />
                  {text}
                </li>
              );
            })}
          </ol>
        )}
      </header>

      <div className="grid gap-3 @3xl:grid-cols-[minmax(0,1fr)_300px] @3xl:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          {manager && suggestion && (
            <div className="flex flex-col gap-1.5 rounded-2xl border border-border p-3.5 sm:rounded-xl">
              <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                <AgentMark />
                {agent.label} suggests
              </span>
              <span className="text-[15px] font-semibold">{suggestion.title}</span>
              <span className="leading-5 text-muted-foreground">{suggestion.detail}</span>
            </div>
          )}
          {!manager && shown === "draft" && (
            <div className={cn("flex items-center gap-3 rounded-2xl p-3.5 sm:rounded-xl", unsettled ? "bg-amber-500/8 dark:bg-amber-500/10" : "bg-emerald-500/8 dark:bg-emerald-500/10")}>
              <AgentMark className="size-6 [&_svg]:size-3.5" />
              <span>
                <span className="block text-[14.5px] font-semibold sm:text-[13.5px]">{unsettled ? `${unsettled} item${unsettled === 1 ? " needs" : "s need"} a fix` : "Ready to submit"}</span>
                <span className="block text-[12.5px] text-muted-foreground">{passing} pass the policy check</span>
              </span>
            </div>
          )}

          <ul className="flex flex-col overflow-hidden rounded-2xl border border-border sm:rounded-xl" aria-label="Items">
            {flagged.map(({ item, flags }) => {
              const isOut = returned.has(item.id);
              const tint = isOut || flags.length === 0 ? "bg-card" : flags.some((f) => f.kind === "meal") ? "bg-amber-500/6 dark:bg-amber-500/10" : "bg-red-500/6 dark:bg-red-500/10";
              return (
                <li key={item.id} className="border-b last:border-b-0">
                  <div className={cn("flex flex-col gap-1.5 px-3.5 py-3", tint)}>
                    <div className="flex items-center gap-3">
                      <CategoryTile category={categoryOf(categories, item.category)} size="md" />
                      <span className={cn("min-w-0 flex-1", isOut && "text-muted-foreground")}>
                        <span className="flex items-center gap-2">
                          <span className={cn("truncate text-[15px] font-medium sm:text-[13.5px]", isOut && "line-through")}>{item.merchant}</span>
                          {isOut && (
                            <Badge tone="danger" size="sm">
                              Returned
                            </Badge>
                          )}
                        </span>
                        <span className="block truncate text-[12.5px] text-muted-foreground">{[shortDate(item.date), item.note].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className={cn("w-20 flex-none whitespace-nowrap text-right text-[15px] font-medium tabular-nums sm:text-[13.5px]", isOut && "text-muted-foreground line-through")}>{fmt(item.amount)}</span>
                      {manager && !locked && (
                        <Button variant={isOut ? "secondary" : "ghost"} size="xs" aria-label={`${isOut ? "Keep" : "Return"} ${item.merchant}`} onClick={() => toggleReturn(item.id)}>
                          {isOut ? "Undo" : "Return"}
                        </Button>
                      )}
                    </div>
                    {flags.length > 0 && (
                      <div className="flex flex-col gap-1.5 pl-12">
                        {flags.map((f) => (
                          <FlagLine key={f.kind} flag={f} policy={policy} fmt={fmt} fmt0={fmt0} item={item} manager={manager} locked={locked} onReason={() => (setReasonText(item.reason ?? ""), setReasonFor(item.id))} onReceipt={() => (setReceipts((s) => new Set(s).add(item.id)), onAttachReceipt?.(item.id))} />
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {!manager && shown === "draft" && onAddItem && (
            <button type="button" onClick={onAddItem} className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-border font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4">
              <Glyph name="plus" />
              Add expense
            </button>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col rounded-2xl border sm:rounded-xl">
            <button type="button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen((v) => !v)} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 text-left sm:min-h-10 sm:rounded-xl [&>svg]:size-4 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <span className="text-muted-foreground [&_svg]:size-4.5">
                <Glyph name="comment" />
              </span>
              <span className="flex-1">{allComments.length ? `${allComments.length} comment${allComments.length === 1 ? "" : "s"}` : "Comments"}</span>
              <span className={cn("text-muted-foreground/60 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) [&_svg]:size-4", commentsOpen && "rotate-90")}>
                <Glyph name="chevron" />
              </span>
            </button>
            {commentsOpen && (
              <div className="flex flex-col gap-3 border-t px-3.5 py-3">
                {allComments.map((c) => (
                  <div key={c.id} className="flex flex-col gap-0.5">
                    <span className="text-[12.5px]">
                      <span className="font-medium">{c.author}</span> <span className="text-muted-foreground">· {c.at}</span>
                    </span>
                    <span>{c.text}</span>
                  </div>
                ))}
                {onComment && (
                  <form onSubmit={addComment} className="flex items-center gap-2">
                    <Input aria-label="Add a comment" placeholder="Add a comment" value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1" />
                    <Button variant="secondary" aria-label="Send comment" icon={<Glyph name="send" />} disabled={!draft.trim()} type="submit" className="rounded-full" />
                  </form>
                )}
              </div>
            )}
          </div>

          {manager && hydrated && (
            <div className="pb-3">
              <ApprovalPrompt approvals={[approval]} actors={[agent]} history={1} onDecision={(a, d) => decide(a, d)} />
            </div>
          )}
        </aside>
      </div>

      {!manager && shown === "draft" && (
        <div className="sticky bottom-0 z-10 -mx-4 mt-auto flex items-center justify-end gap-2.5 border-t bg-card/95 px-4 pt-3 pb-3 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:static sm:mx-0 sm:border-t-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <span className="flex flex-col sm:items-end">
            <span className="text-[12px] text-muted-foreground">Total</span>
            <span className="whitespace-nowrap tabular-nums text-[17px] font-semibold">{fmt(total)}</span>
          </span>
          <Button disabled={unsettled > 0} loading={submitting} icon={<Glyph name="send" />} onClick={submit}>
            Submit
          </Button>
        </div>
      )}
      {!manager && shown !== "draft" && status === "submitted" && <p className="rounded-xl bg-muted px-3.5 py-2.5">Submitted. Your manager has it now.</p>}

      <Sheet
        open={Boolean(reasonItem)}
        onOpenChange={(o) => !o && setReasonFor(null)}
        side={side} size="sm"
        title={reasonItem ? `Why ${reasonItem.merchant}?` : "Reason"}
        description={reasonFlag ? flagText(reasonFlag, policy, fmt, fmt0) : undefined}
        footer={
          <Button
            disabled={!reasonText.trim()}
            onClick={() => {
              if (!reasonFor) return;
              const text = reasonText.trim();
              setReasons((r) => ({ ...r, [reasonFor]: text }));
              onReason?.(reasonFor, text);
              setReasonFor(null);
            }}
            className={side === "bottom" ? "w-full" : undefined}
          >
            Save reason
          </Button>
        }
      >
        <Textarea aria-label="Reason" placeholder="The client meeting ran late and the hotel kitchen was closed." value={reasonText} onChange={(e) => setReasonText(e.target.value)} minRows={2} data-autofocus />
      </Sheet>
    </section>
  );
}

/** The approval with the manager's answer and the time it was given. */
const answered = (a: Approval, decision: ApprovalDecision): Approval => ({ ...a, decision, decidedAt: Date.now() });

/** The sentence of a flag: how far over the limit, or why a receipt is needed. */
function flagText(flag: ReportFlag, policy: ReportPolicy, fmt: (n: number) => string, fmt0: (n: number) => string): string {
  return flag.kind === "meal" ? `${fmt(flag.over)} over the ${fmt0(policy.mealLimit)} meal limit` : `No receipt, required over ${fmt0(policy.receiptOver)}`;
}

interface FlagLineProps {
  flag: ReportFlag;
  policy: ReportPolicy;
  fmt: (n: number) => string;
  fmt0: (n: number) => string;
  item: ReportItem;
  manager: boolean;
  locked: boolean;
  onReason: () => void;
  onReceipt: () => void;
}

/** One policy flag on a row, with the fix the employee makes (or the reason the manager reads). */
function FlagLine({ flag, policy, fmt, fmt0, item, manager, locked, onReason, onReceipt }: FlagLineProps) {
  return (
    <>
      <span className={cn("flex items-center gap-1.5 text-[12.5px] font-medium [&_svg]:size-3.5", flag.kind === "meal" ? "text-amber-700 dark:text-amber-400" : "text-red-700 dark:text-red-400")}>
        <Glyph name="alert" />
        {flagText(flag, policy, fmt, fmt0)}
      </span>
      {flag.kind === "meal" && item.reason && <span className="text-[12.5px] text-muted-foreground">{manager ? `Reason: “${item.reason}”` : `Your reason: “${item.reason}”`}</span>}
      {!manager && !locked && (
        <span className="flex flex-wrap gap-2 pt-1">
          {flag.kind === "meal" ? (
            <Button variant="secondary" size="sm" icon={<Glyph name="pencil" />} onClick={onReason}>
              {item.reason ? "Edit reason" : "Add a reason"}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" icon={<Glyph name="camera" />} onClick={onReceipt}>
              Add receipt
            </Button>
          )}
        </span>
      )}
    </>
  );
}
