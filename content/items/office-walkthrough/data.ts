import type { OfficeAgent, OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";
import type { WalkStop } from "@/components/ui/some-uiux/office-walkthrough/office-walkthrough";

export const ROOMS: OfficeRoom[] = [
  { id: "support", label: "Support" },
  { id: "billing", label: "Billing" },
  { id: "intake", label: "Intake" },
  { id: "build", label: "Build" },
];

export const AGENTS: OfficeAgent[] = [
  { id: "sorter", name: "Sorter", room: "intake", state: "working", tool: "triage", say: "14 new tickets, 3 urgent", color: "#1d6fd1", hair: "cap" },
  { id: "reader", name: "Reader", room: "intake", state: "thinking", say: "Two of these are the same bug", color: "#be123c", hair: "fringe" },
  { id: "patch", name: "Patch", room: "build", state: "idle", say: "Waiting for a repro", color: "#7c3aed", hair: "cap" },
  { id: "mender", name: "Mender", room: "support", state: "working", tool: "search_orders", say: "Order 4471 shipped damaged", color: "#0f9d63", hair: "cap", accessory: "headset" },
  { id: "tally", name: "Tally", room: "billing", state: "idle", say: "Books are closed for today", color: "#ea580c", hair: "long" },
];

const REFUND = {
  title: "Refund $240.00 to order 4471",
  detail: "issue_refund(order: 4471, amount: 240.00)\nReason: damaged in transit\nOver the $200 auto-approve limit",
};

export const STOPS: WalkStop[] = [
  { title: "Monday, 9:14", text: "Five agents across four rooms. Each room will ask you one thing on the way through." },
  {
    focus: "intake",
    title: "Intake sorts the morning",
    text: "Sorter read 14 tickets. Two of them describe the same checkout bug.",
    agents: [{ id: "reader", say: "Same bug as #2231?" }],
    choice: {
      prompt: "What happens to the duplicate?",
      options: [
        { id: "merge", label: "Merge into one", result: "Reader folds #2240 into #2231 and sends the repro to Build.", agents: [{ id: "reader", state: "done", say: "Merged into #2231, repro to Patch", handoffTo: "patch" }] },
        { id: "keep", label: "Keep both open", result: "Both stay open, linked, so nobody fixes it twice.", agents: [{ id: "reader", state: "working", tool: "link_issues", say: "Linked #2240 to #2231" }] },
      ],
    },
  },
  {
    focus: "build",
    title: "Build takes the repro",
    text: "Patch ran the failing test: 1 of 42 red. The fix is ready.",
    agents: [{ id: "patch", state: "working", tool: "run_tests", say: "Fix ready, 42 of 42 green" }],
    choice: {
      prompt: "How does the fix go out?",
      options: [
        { id: "flag", label: "Ship behind a flag", result: "It reaches 5% of checkouts first, then everyone by noon.", agents: [{ id: "patch", tool: "deploy", say: "Live for 5% behind a flag" }] },
        { id: "review", label: "Wait for review", result: "Patch opens a pull request and waits for a person.", agents: [{ id: "patch", state: "idle", tool: undefined, say: "Waiting on a review" }] },
      ],
    },
  },
  {
    focus: "support",
    title: "Support finds a refund",
    text: "Order 4471 arrived damaged. The customer asked for their $240 back.",
    agents: [{ id: "mender", say: "Customer wants $240 back" }],
    choice: {
      prompt: "What do you offer?",
      options: [
        { id: "refund", label: "Refund $240", result: "Over the $200 limit, so Billing has to sign it." },
        { id: "credit", label: "Store credit $260", result: "Credit needs no sign-off. Mender sends the code.", agents: [{ id: "mender", tool: "issue_credit", say: "Sent a $260 credit code" }] },
      ],
    },
  },
  {
    focus: "tally",
    title: "Billing needs a yes",
    text: "The refund is over the $200 auto-approve limit, so Tally waits at the Approval desk for you.",
    agents: [{ id: "tally", state: "blocked", say: "Refund over the limit, need a yes", approval: REFUND }],
    when: {
      credit: { title: "Billing has nothing to sign", text: "Store credit stays under every limit, so Tally keeps the books closed.", agents: [{ id: "tally", state: "idle", say: "Nothing to sign today", approval: undefined }] },
      approved: { agents: [{ id: "tally", state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471" }] },
      denied: { agents: [{ id: "tally", state: "idle", tool: undefined, say: "Refund held, back to Support" }] },
    },
  },
  {
    focus: "mender",
    title: "Support closes the loop",
    text: "Mender writes to the customer with what you decided.",
    agents: [{ id: "mender", tool: "send_reply", say: "Writing to the customer" }],
    when: {
      denied: { text: "The refund was held, so Mender offers store credit while Billing takes another look.", agents: [{ id: "mender", say: "Offering credit while we check" }] },
      credit: { agents: [{ id: "mender", say: "Sending the credit code" }] },
    },
  },
];
