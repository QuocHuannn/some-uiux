"use client";

import type { ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { ContextWindow } from "@/components/ui/some-uiux/context-window/context-window";
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { UptimeBar } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";
import { dayRange, type UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar-utils";
import type { Actor, Approval } from "@/lib/some-uiux/types";

/** Shared by the Statement examples: four small cards built from real components. */

const CARD = "rounded-2xl border border-border bg-card p-4 text-left shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_28px_-20px_rgb(0_0_0/0.25)]";

const ACTORS: Actor[] = [{ id: "nova", type: "agent", label: "Nova", model: "Atlas 5" }];

const DAYS: UptimeDay[] = dayRange("2026-11-11", 30).map((date) => (date === "2026-10-24" ? { date, status: "degraded", downtimeMinutes: 22, note: "Slow replies from the model API." } : { date, status: "up" }));

function Working() {
  return (
    <div className={CARD}>
      <p className="mb-3 text-[12px] font-medium text-muted-foreground">Nova is working</p>
      <ThinkingState
        variant="compact"
        label="Working on refunds"
        defaultOpen
        steps={[
          { id: "read", kind: "read", title: "Read ticket #4821", status: "done" },
          { id: "policy", kind: "search", title: "Checking the refund policy", status: "running" },
        ]}
      />
    </div>
  );
}

// A fixed clock: the request always reads as four minutes old, on the server and in the browser alike.
const APPROVALS: Approval[] = [{ id: "refund", actor: "nova", title: "Refund $120.00 to order #4821", detail: "Customer: Mia Tran. Damaged on arrival, inside 30 days.", requestedAt: 0 }];

function Approval1() {
  return <ApprovalPrompt approvals={APPROVALS} actors={ACTORS} live={false} now={4 * 60_000} />;
}

function Context() {
  return (
    <ContextWindow
      title="Nova's context"
      limit={200_000}
      segments={[
        { id: "sys", label: "Instructions", tokens: 6_200, kind: "system" },
        { id: "tools", label: "Tools", tokens: 14_800, kind: "tools" },
        { id: "hist", label: "Ticket history", tokens: 71_400, kind: "history" },
        { id: "files", label: "Refund policy", tokens: 28_900, kind: "files" },
        { id: "out", label: "Reply", tokens: 16_000, kind: "output" },
      ]}
    />
  );
}

function Uptime() {
  return (
    <div className={CARD}>
      <p className="mb-3 text-[12px] font-medium text-muted-foreground">Nova, last 30 days</p>
      <UptimeBar days={DAYS} label="Replies within 2 s" size="sm" startLabel="30 days ago" />
    </div>
  );
}

export const STATEMENT_STRIP: ReactNode[] = [<Working key="w" />, <Approval1 key="a" />, <Context key="c" />, <Uptime key="u" />];
