"use client";

import { useEffect, useMemo } from "react";
import { RunBudgetBoard } from "@/components/ui/some-uiux/run-budget-board/run-budget-board";
import { createAgentRun } from "@/lib/some-uiux/run";
import type { Actor, AgentEvent } from "@/lib/some-uiux/types";

export const title = "Run Budget and Board";

const ACTORS: Actor[] = [
  { id: "you", type: "human", label: "You" },
  { id: "dispatcher", type: "agent", label: "Dispatcher", model: "Atlas Max 5", root: true, spend: 0.1 },
  { id: "classifier", type: "agent", label: "Classifier", model: "Atlas Mini 5", spend: 0.03, activity: "Tagging 12 new tickets" },
  { id: "policy", type: "agent", label: "Policy lookup", model: "Lumen 2 Pro", spend: 0.08, activity: "Reading the EU refund policy" },
  { id: "billing", type: "agent", label: "Billing agent", model: "Atlas 5", spend: 0.07 },
  { id: "drafter", type: "agent", label: "Reply drafter", model: "Atlas 5", spend: 0.08, activity: "Drafting 5 replies" },
  { id: "tone", type: "agent", label: "Tone reviewer", model: "Atlas Mini 5", spend: 0.03 },
  { id: "escalation", type: "agent", label: "Escalation", model: "Atlas 5", spend: 0.03 },
  { id: "t-helpdesk", type: "tool", label: "Helpdesk" },
  { id: "t-help", type: "tool", label: "Help center" },
  { id: "t-huddle", type: "tool", label: "Huddle" },
];

function seed(now: number): AgentEvent[] {
  const span = (id: string, from: string, to: string, at: number): AgentEvent[] => [
    { type: "span.start", id, from, to, at },
    { type: "span.end", id, at: at + 400 },
  ];
  return [
    { type: "task.start", id: "dispatch", actor: "dispatcher", title: "Split 48 tickets by topic", at: now - 120_000 },
    { type: "task.end", id: "dispatch", at: now - 108_000, summary: "31 billing and account, 12 shipping and 5 other.", handoffTo: "classifier" },
    { type: "task.start", id: "tone", actor: "tone", title: "Check the tone of 8 replies", at: now - 70_000 },
    { type: "task.end", id: "tone", at: now - 30_000, summary: "Two replies softened; six were fine as written." },
    { type: "task.start", id: "escalate", actor: "escalation", title: "Page on-call for the checkout outage", at: now - 60_000 },
    ...span("esc-1", "escalation", "t-huddle", now - 50_000),
    { type: "task.end", id: "escalate", at: now - 36_000, summary: "Posted in #incidents; Dana is on it." },
    { type: "task.start", id: "classify", actor: "classifier", title: "Tag 12 new tickets", at: now - 62_000 },
    ...[0, 1].flatMap((i) => span(`cl-${i}`, "classifier", "t-helpdesk", now - 55_000 + i * 8000)),
    { type: "span.start", id: "cl-live", from: "classifier", to: "t-helpdesk", at: now - 1000 },
    { type: "task.start", id: "policy", actor: "policy", title: "Read the EU refund policy", at: now - 50_000 },
    ...span("po-0", "policy", "t-help", now - 45_000),
    { type: "span.start", id: "po-live", from: "policy", to: "t-help", at: now - 1000 },
    { type: "task.start", id: "draft", actor: "drafter", title: "Draft replies for the 5 refund tickets", at: now - 36_000 },
    { type: "span.start", id: "dr-live", from: "drafter", to: "t-helpdesk", at: now - 1000 },
    { type: "task.start", id: "refund", actor: "billing", title: "Refund order #4812", at: now - 24_000 },
    { type: "approval.request", id: "refund-ok", actor: "billing", task: "refund", title: "Refund order #4812", detail: "Duplicate charge on 2026-11-09, both 14:02. The second one is a retry; refund it in full.", at: now - 24_000 },
  ];
}

export default function RunBudgetBoardExample() {
  const run = useMemo(() => createAgentRun({ initial: { actors: ACTORS } }), []);
  // The events carry times, so they are added after mount, where the clock can be read.
  useEffect(() => run.emit(seed(Date.now())), [run]);
  return <RunBudgetBoard run={run} lazy={false} />;
}
