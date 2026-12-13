"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { createAgentRun } from "@/lib/some-uiux/run";
import type { AgentEvent, ApprovalDecision } from "@/lib/some-uiux/types";
import { GLYPH } from "../icons";

/*
 * Review: an agent stops before a risky tool call and asks. Approve and the call runs and lands in the tool calls
 * above; deny and it never runs. Both the prompt and the calls read one run store, fed with run events.
 */

const DETAIL = `Subject: Tuesday’s checkout outage

Hi, on Tuesday between 10:14 and 11:02 some card payments failed at checkout. It is fixed, and no card was charged twice. If an order did not go through, you can place it again from your cart.`;

const SEARCH = (
  <svg {...GLYPH}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3.25 3.25" />
  </svg>
);
const PEN = (
  <svg {...GLYPH}>
    <path d="M10.5 2.75 13.25 5.5 6 12.75H3.25V10z" />
  </svg>
);
const MAIL = (
  <svg {...GLYPH}>
    <rect x="2" y="3.5" width="12" height="9" rx="1.75" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </svg>
);

/** The run so far, ending with the request for approval at `now`: the calls before it are stamped seconds earlier. */
const setup = (now: number): AgentEvent[] => {
  const T0 = now - 4000;
  return [
    { type: "reset" },
    { type: "actor", actor: { id: "support", type: "agent", label: "Support", model: "Atlas 5" } },
    { type: "actor", actor: { id: "tickets", type: "tool", label: "search_tickets", icon: SEARCH } },
    { type: "actor", actor: { id: "draft", type: "tool", label: "draft_email", icon: PEN } },
    { type: "actor", actor: { id: "mail", type: "tool", label: "send_email", icon: MAIL } },
    { type: "span.start", id: "c1", from: "support", to: "tickets", at: T0 },
    { type: "span.end", id: "c1", outcome: "success", summary: "1,204 customers with a failed payment", at: T0 + 1400 },
    { type: "span.start", id: "c2", from: "support", to: "draft", at: T0 + 1500 },
    { type: "span.end", id: "c2", outcome: "success", summary: "Outage email, 61 words", at: T0 + 3900 },
    { type: "approval.request", id: "send", actor: "support", title: "Email 1,204 customers about Tuesday’s outage", detail: DETAIL, at: now },
  ];
};

export default function PlayReview() {
  const run = useMemo(() => createAgentRun(), []);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const [sending, setSending] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const focusApprove = useRef(false);

  // Stamped with the real clock when the tab opens, so durations and "ago" read as seconds, before the first paint.
  useLayoutEffect(() => run.emit(setup(Date.now())), [run]);

  // After Start over, the keyboard goes back to Approve (the button that was pressed is gone).
  useEffect(() => {
    if (decision !== null || !focusApprove.current) return;
    focusApprove.current = false;
    [...(root.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((b) => b.textContent?.trim().startsWith("Approve"))?.focus();
  }, [decision]);

  const reset = () => {
    run.emit(setup(Date.now()));
    focusApprove.current = true;
    setDecision(null);
    setSending(false);
  };

  useEffect(() => {
    if (!sending) return;
    const t = window.setTimeout(() => {
      run.emit({ type: "span.end", id: "c3", outcome: "success", summary: "Sent to 1,204 customers" });
      setSending(false);
    }, 1800);
    return () => clearTimeout(t);
  }, [sending, run]);

  const decide = (_: unknown, d: ApprovalDecision) => {
    run.emit({ type: "approval.resolve", id: "send", decision: d });
    setDecision(d);
    // Approve and Deny leave with the prompt: the keyboard lands on the outcome.
    statusRef.current?.focus();
    if (d === "approved") {
      run.emit({ type: "span.start", id: "c3", from: "support", to: "mail", summary: "1,204 recipients" });
      setSending(true);
    }
  };

  const status =
    decision === null ? "Waiting for your decision." : decision === "denied" ? "Denied: the email was not sent." : sending ? "Approved: sending…" : "Approved: the email was sent.";

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-contain">
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-6 sm:py-8">
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6">
          Tell everyone who hit the checkout outage that it’s fixed.
        </p>
        <ToolCallGroup run={run} defaultOpen />
        <ApprovalPrompt run={run} onDecision={decide} history={1} live={false} />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p ref={statusRef} role="status" tabIndex={-1} className="rounded-md text-[13px] text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            {status}
          </p>
          {decision !== null && !sending && (
            <Button variant="ghost" size="sm" onClick={reset}>
              Start over
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
