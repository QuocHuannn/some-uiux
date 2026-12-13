import type { Actor, AgentEvent } from "@/lib/some-uiux/types";

/** The support run both Run Overview and Run Trace show: one dispatcher, five specialists, four tools and one request waiting on a person. */
export const ACTORS: Actor[] = [
  { id: "you", type: "human", label: "You" },
  { id: "lead", type: "agent", label: "Dispatcher", model: "Atlas Max 5", root: true, state: "busy", activity: "Routing 48 inbound tickets", spend: 0.1 },
  { id: "classify", type: "agent", label: "Classifier", model: "Atlas Mini 5", state: "busy", activity: "Tagging 12 new tickets", spend: 0.03 },
  { id: "research", type: "agent", label: "Policy lookup", model: "Lumen 2 Pro", state: "busy", activity: "Reading the EU refund policy", spend: 0.08 },
  { id: "billing", type: "agent", label: "Billing agent", model: "Atlas 5", state: "blocked", activity: "Waiting on approval", spend: 0.07 },
  { id: "draft", type: "agent", label: "Reply drafter", model: "Atlas 5", state: "busy", activity: "Drafting 5 replies", spend: 0.08 },
  { id: "review", type: "agent", label: "Tone reviewer", model: "Atlas Mini 5", state: "idle", activity: "Finished: Check the tone of 8 replies", spend: 0.03 },
  { id: "escalate", type: "agent", label: "Escalation", model: "Atlas 5", state: "finished", activity: "post in #incidents", spend: 0.03 },
  { id: "helpdesk", type: "tool", label: "Helpdesk" },
  { id: "kb", type: "tool", label: "Help center" },
  { id: "paylane", type: "tool", label: "Paylane" },
  { id: "huddle", type: "tool", label: "Huddle" },
];

export const LINKS: [string, string][] = [
  ["you", "lead"],
  ["lead", "classify"],
  ["lead", "research"],
  ["lead", "billing"],
  ["lead", "draft"],
  ["lead", "review"],
  ["lead", "escalate"],
  ["classify", "helpdesk"],
  ["draft", "helpdesk"],
  ["research", "kb"],
  ["billing", "paylane"],
  ["escalate", "huddle"],
];

const SECOND = 1000;

/** Spans that fall inside the last minute, newest a few seconds old: they make the call rates (7 a minute). */
export const recentCalls = (now: number): AgentEvent[] => {
  const call = (id: string, from: string, to: string, ago: number, dur = 2): AgentEvent[] => [
    { type: "span.start", id, from, to, at: now - ago * SECOND },
    { type: "span.end", id, at: now - (ago - dur) * SECOND },
  ];
  return [
    ...call("r1", "classify", "helpdesk", 40),
    ...call("r2", "classify", "helpdesk", 26),
    ...call("r3", "draft", "helpdesk", 14),
    ...call("r4", "lead", "draft", 22),
    ...call("r5", "research", "kb", 33),
    ...call("r6", "research", "kb", 9),
    ...call("r7", "billing", "paylane", 17),
  ];
};

export const overviewEvents = (now: number): AgentEvent[] => [
  { type: "reset" },
  ...ACTORS.map((actor): AgentEvent => ({ type: "actor", actor })),
  ...LINKS.map(([from, to]): AgentEvent => ({ type: "link", from, to })),
  { type: "task.start", id: "t-lead", actor: "lead", title: "Routing 48 inbound tickets", at: now - 154 * SECOND },
  ...recentCalls(now),
  {
    type: "approval.request",
    id: "refund",
    actor: "billing",
    title: "Refund $49.00 to order #4812",
    detail: "Duplicate charge on 2026-11-09, both 14:02. The customer is on the Team plan; refunds under $100 need a person to approve.",
    at: now - 18 * SECOND,
  },
];
