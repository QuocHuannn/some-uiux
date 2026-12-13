import type { Actor, AgentEvent } from "@/lib/some-uiux/types";

/** One support run, 2m 32s in: seven agents, four tools, one refund waiting on you. Times are relative to `now`. */
export function triageEvents(now: number): AgentEvent[] {
  const t0 = now - 151_000;
  const at = (s: number) => t0 + s * 1000;
  const actors: Actor[] = [
    { id: "dispatcher", type: "agent", label: "Dispatcher", model: "Atlas Max 5", root: true, state: "busy", activity: "Routing 48 inbound tickets", spend: 0.1 },
    { id: "classifier", type: "agent", label: "Classifier", model: "Atlas Mini 5", state: "busy", activity: "Tagging 12 new tickets", spend: 0.03 },
    { id: "policy", type: "agent", label: "Policy lookup", model: "Lumen 2 Pro", state: "busy", activity: "Reading the EU refund policy", spend: 0.08 },
    { id: "billing", type: "agent", label: "Billing agent", model: "Atlas 5", state: "blocked", activity: "Waiting on approval", spend: 0.07 },
    { id: "drafter", type: "agent", label: "Reply drafter", model: "Atlas 5", state: "busy", activity: "Drafting 5 replies", spend: 0.08 },
    { id: "tone", type: "agent", label: "Tone reviewer", model: "Atlas Mini 5", state: "idle", activity: "Finished: Check the tone of 8 replies", spend: 0.03 },
    { id: "escalation", type: "agent", label: "Escalation", model: "Atlas 5", state: "finished", activity: "post in #incidents", spend: 0.03 },
    { id: "you", type: "human", label: "You" },
    { id: "help", type: "tool", label: "Help center" },
    { id: "helpdesk", type: "tool", label: "Helpdesk" },
    { id: "paylane", type: "tool", label: "Paylane" },
    { id: "huddle", type: "tool", label: "Huddle" },
  ];
  const links: [string, string][] = [
    ["you", "dispatcher"],
    ["dispatcher", "policy"],
    ["dispatcher", "drafter"],
    ["dispatcher", "escalation"],
    ["dispatcher", "classifier"],
    ["dispatcher", "billing"],
    ["dispatcher", "tone"],
    ["policy", "help"],
    ["escalation", "huddle"],
    ["classifier", "helpdesk"],
    ["billing", "paylane"],
    ["billing", "helpdesk"],
  ];
  const call = (id: string, from: string, to: string, summary: string, s: number, e?: number, failed?: string): AgentEvent[] => [
    { type: "span.start", id, from, to, summary, at: at(s) },
    ...(e === undefined ? [] : [{ type: "span.end", id, at: at(e), outcome: failed ? "failure" : "success", error: failed } as AgentEvent]),
  ];
  return [
    { type: "reset" },
    ...actors.map((actor): AgentEvent => ({ type: "actor", actor })),
    ...links.map(([from, to]): AgentEvent => ({ type: "link", from, to })),
    { type: "task.start", id: "t-split", actor: "dispatcher", title: "Split 48 tickets by topic", at: at(0) },
    { type: "task.end", id: "t-split", at: at(12), summary: "31 billing and account, 12 how-to, 5 bugs", handoffTo: "classifier" },
    { type: "task.start", id: "t-page", actor: "escalation", title: "Page on-call for the checkout outage", at: at(30) },
    ...call("c1", "escalation", "huddle", "post in #incidents", 32, 35),
    { type: "task.end", id: "t-page", at: at(54), summary: "Posted in #incidents; Dana is on it" },
    { type: "task.start", id: "t-tone", actor: "tone", title: "Check the tone of 8 replies", at: at(20) },
    { type: "task.end", id: "t-tone", at: at(60), summary: "Two replies softened; six were fine" },
    { type: "task.start", id: "t-tag", actor: "classifier", title: "Tag 12 new tickets", at: at(90) },
    ...call("c2", "dispatcher", "classifier", "Tag new tickets", 89, 129),
    ...call("c3", "classifier", "helpdesk", "list tickets: new", 91, 93),
    ...call("c4", "classifier", "helpdesk", "update #4801 tags", 95, 98, "409: ticket was updated by another agent"),
    ...call("c5", "classifier", "helpdesk", "update #4801 tags", 102, 104),
    { type: "task.start", id: "t-policy", actor: "policy", title: "Read the EU refund policy", at: at(102) },
    ...call("c6", "policy", "help", "search: EU refund window", 104, 107),
    ...call("c7", "policy", "help", "open: Consumer rights", 108, 112),
    { type: "task.start", id: "t-draft", actor: "drafter", title: "Draft replies for the 5 refund tickets", at: at(116) },
    ...call("c8", "dispatcher", "drafter", "Draft refund replies", 117),
    ...call("c9", "drafter", "helpdesk", "read ticket #4812", 119, 121),
    ...call("c10", "billing", "paylane", "find charge for #4812", 122, 125),
    { type: "task.start", id: "t-refund", actor: "billing", title: "Refund order #4812", at: at(128) },
    {
      type: "approval.request",
      id: "a-refund",
      actor: "billing",
      task: "t-refund",
      title: "Refund $49.00 to order #4812",
      detail: "Duplicate charge on 2026-11-09, both 14:02. The customer is on the Team plan; refunds under $100 need a person to approve.",
      at: at(136),
    },
  ];
}
