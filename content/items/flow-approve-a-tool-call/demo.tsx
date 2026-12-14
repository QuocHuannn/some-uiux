"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApproveAToolCallFlow } from "@/components/ui/some-uiux/flows/approve-a-tool-call";
import type { PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Approval, ApprovalDecision, Span } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

const ACTORS: Actor[] = [
  { id: "payables", type: "agent", label: "Payables", model: "Atlas 5" },
  { id: "invoices", type: "tool", label: "invoices.list" },
  { id: "match", type: "tool", label: "purchase_orders.match" },
  { id: "pay", type: "tool", label: "payments.create" },
  { id: "notes", type: "tool", label: "team_notes.post" },
];

const GOAL = "Pay the vendor invoices due this week, once each one matches a purchase order.";

const PAYMENT = ["vendor:   Halden Supply Co.", "invoice:  INV-2041 (due Thu, Dec 17)", "matches:  PO-7782, received in full", "amount:   4,180.00 USD", "from:     Operating account ••4410"].join("\n");

/**
 * Where the journey is: 0 plan proposed, 1 calls running, 2 the payment waits for a person, 3 the run carried on
 * (`decision` says how). `settled` is false while the call the answer released is still running.
 */
interface Moment {
  at: 0 | 1 | 2 | 3;
  decision: ApprovalDecision;
  settled: boolean;
}

function plan(m: Moment, t: number): PlanStep[] {
  const done = (id: string, title: string, detail: string, from: number, to: number): PlanStep => ({ id, title, detail, status: "done", startedAt: t + from, endedAt: t + to });
  const denied = m.decision === "denied";
  return [
    m.at >= 1 ? done("find", "Find unpaid invoices due this week", "3 due by Friday", 0, 900) : { id: "find", title: "Find unpaid invoices due this week", detail: "invoices.list" },
    m.at >= 2
      ? done("match", "Match each invoice to a purchase order", "1 of 3 matches; 2 wait on a PO", 1000, 2300)
      : m.at === 1
        ? { id: "match", title: "Match each invoice to a purchase order", detail: "purchase_orders.match", status: "active", startedAt: t + 1000 }
        : { id: "match", title: "Match each invoice to a purchase order", detail: "purchase_orders.match" },
    m.at === 3
      ? denied
        ? { id: "pay", title: "Pay the matched invoice", detail: "Held: you declined the payment", status: "declined", gate: true }
        : m.settled
          ? done("pay", "Pay the matched invoice", "INV-2041 paid, $4,180.00", 2400, 3600)
          : { id: "pay", title: "Pay the matched invoice", detail: "payments.create", status: "active", startedAt: t + 2400, gate: true }
      : m.at === 2
        ? { id: "pay", title: "Pay the matched invoice", detail: "payments.create", status: "waiting", gate: { title: "Pay INV-2041 to Halden Supply Co.", detail: PAYMENT } }
        : { id: "pay", title: "Pay the matched invoice", detail: "payments.create", gate: true },
    m.at === 3 && m.settled ? done("note", "Leave a note for the team", "Posted to #finance", 3700, 4300) : { id: "note", title: "Leave a note for the team", detail: "team_notes.post" },
  ];
}

function calls(m: Moment, t: number): Span[] {
  if (m.at === 0) return [];
  const list: Span[] = [
    { id: "c1", from: "payables", to: "invoices", startedAt: t, endedAt: t + 900, outcome: "success", summary: "Listed 3 unpaid invoices due by Fri, Dec 18", input: { status: "unpaid", due_before: "2026-12-18" } },
    m.at === 1
      ? { id: "c2", from: "payables", to: "match", startedAt: t + 1000, summary: "Matching INV-2041, INV-2044, INV-2050 to open POs" }
      : { id: "c2", from: "payables", to: "match", startedAt: t + 1000, endedAt: t + 2300, outcome: "success", summary: "Matched INV-2041 to PO-7782; 2 invoices have no PO yet" },
  ];
  if (m.at === 3 && m.decision === "approved")
    list.push(
      m.settled
        ? { id: "c3", from: "payables", to: "pay", startedAt: t + 2400, endedAt: t + 3600, outcome: "success", summary: "Paid INV-2041: $4,180.00 to Halden Supply Co." }
        : { id: "c3", from: "payables", to: "pay", startedAt: t + 2400, summary: "Paying INV-2041: $4,180.00 to Halden Supply Co." },
    );
  if (m.at === 3 && m.settled)
    list.push({
      id: "c4",
      from: "payables",
      to: "notes",
      startedAt: t + 3700,
      endedAt: t + 4300,
      outcome: "success",
      summary: m.decision === "approved" ? "Posted to #finance: 1 paid, 2 waiting on a PO" : "Posted to #finance: payment held for review, 2 waiting on a PO",
    });
  return list;
}

function approvals(m: Moment, t: number): Approval[] {
  if (m.at < 2) return [];
  const a: Approval = { id: "pay-2041", actor: "payables", title: "Pay INV-2041 to Halden Supply Co.", detail: PAYMENT, task: "Pay the matched invoice", requestedAt: t + 2350 };
  return [m.at === 3 ? { ...a, decision: m.decision, decidedAt: t + 2400 } : a];
}

const opening = (start: number): Moment => ({ at: Math.min(3, Math.max(0, start)) as Moment["at"], decision: "approved", settled: true });

/** The journey opened at `start` (0 plan, 1 tool call, 2 approval, 3 run continues), then live from there. */
export function ApproveAToolCallDemo({ start }: { start: number }) {
  const [m, setM] = useState<Moment>(() => opening(start));
  // The run's clock: calls are placed relative to it so their durations read true. It is read after mount so the
  // server render matches; until then the steps and calls count from 0 and no clock time shows.
  const [t, setT] = useState(0);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setT(Date.now() - 4500), []);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const later = (ms: number, next: Moment) => void timers.current.push(setTimeout(() => setM(next), ms));
  useEffect(() => stop, []);

  const restart = useCallback(() => {
    stop();
    setM(opening(start));
  }, [start]);

  // A frame opened at "tool call" plays its last call out, then the payment asks for you. Long enough that the frame
  // reads as running when it opens (its gallery picture is taken a moment after load).
  useEffect(() => {
    if (m.at !== 1) return;
    const id = setTimeout(() => setM({ at: 2, decision: "approved", settled: true }), 4000);
    return () => clearTimeout(id);
  }, [m.at]);

  return (
    <>
      <div className="mx-auto w-full max-w-[600px] px-4 py-8 sm:py-10">
        <ApproveAToolCallFlow
          stage={m.at === 0 ? "plan" : "run"}
          goal={GOAL}
          steps={plan(m, t)}
          actors={ACTORS}
          calls={calls(m, t)}
          approvals={approvals(m, t)}
          onApprovePlan={() => setM({ at: 1, decision: "approved", settled: true })}
          onEditPlan={() => {}}
          onDecision={(_, decision) => {
            stop();
            setM({ at: 3, decision, settled: false });
            later(decision === "approved" ? 1400 : 700, { at: 3, decision, settled: true });
          }}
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
