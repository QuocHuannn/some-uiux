import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-approve-a-tool-call",
  title: "Approve a tool call flow",
  description: "Read the agent's plan and approve it, watch its tool calls run, answer the one call that needs you, and see the run carry on. Steps: Plan, Tool call, Approval, Run continues.",
  section: "Flows",
  category: "Agent flows",
  usedFor: ["Approve an agent's plan", "Gate a payment or a send", "Show tool calls as they run", "Human-in-the-loop runs", "Pause a run for one answer"],
  examples: [
    { title: "Plan", controls: ["Restart"], registry: ["flow-approve-a-tool-call"] },
    { title: "Tool call", controls: ["Restart"], registry: ["flow-approve-a-tool-call"] },
    { title: "Approval", controls: ["Restart"], registry: ["flow-approve-a-tool-call"] },
    { title: "Run continues", controls: ["Restart"], registry: ["flow-approve-a-tool-call"] },
  ],
  registry: ["flow-approve-a-tool-call", "agent-plan", "tool-call-card", "approval-prompt"],
  props: [
    {
      title: "ApproveAToolCallFlow",
      rows: [
        { name: "steps", type: "PlanStep[]", description: "The plan, in order. Its step states follow the run." },
        { name: "goal", type: "ReactNode", description: "What the plan is for, under its title." },
        { name: "actors", type: "Actor[]", description: "The agent and its tools, for names and icons." },
        { name: "calls", type: "Span[]", description: "The tool calls so far, oldest first. A call with no outcome is running." },
        { name: "approvals", type: "Approval[]", description: "Requests waiting on the person, and the ones already decided." },
        { name: "onApprovePlan", type: "() => void", description: "The person approved the plan: start the run. The flow moves to the run." },
        { name: "onEditPlan", type: "() => void", description: "Shows Edit plan next to Approve plan." },
        { name: "onDecision", type: "(approval, decision) => void", description: "Approve or Deny on a request. The flow shows the answer at once; send it to the run." },
        { name: "onEditRequest", type: "(approval) => void", description: "Adds Edit to a request: change the proposal before deciding." },
        { name: "onRetry", type: "(call) => void", description: "Shows Retry on a failed call." },
        { name: "renderDetail", type: "(approval) => ReactNode", default: "a code block", description: "Replaces the code block under a request: a diff, a cost line." },
        { name: "stage / defaultStage / onStageChange", type: "\"plan\" | \"run\"", default: "\"plan\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Plan", moves: "Agent Plan lists the steps with Approve plan and Edit plan. Nothing runs until Approve plan.", timing: "until the person approves" },
    { state: "Tool call", moves: "The plan folds to one line; each call lands in the list as it starts and settles with its time and outcome.", timing: "as the run reports calls" },
    { state: "Approval", moves: "The gated call waits in Approval Prompt with its full payload and Approve / Deny; the plan step reads Waiting.", timing: "until the person answers" },
    { state: "Run continues", moves: "The answer shows at once on the request; approved calls run, a denied one is struck from the plan and the run reports it.", timing: "as the run reports calls" },
  ],
  worksWith: [
    { slug: "agent-plan", title: "Agent Plan", note: "The plan to approve, collapsed to one line while it runs." },
    { slug: "tool-call-card", title: "Tool Call Card", note: "One row per call, with its time, outcome and Retry." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The call that needs a person, with Approve and Deny." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-approve-a-tool-call.json`. The flow file is yours to edit; it only moves between the blocks and keeps the answers it has shown.",
        "Call your runtime from `onApprovePlan` and `onDecision`, then feed `steps`, `calls` and `approvals` back as the run moves. An answer shows on the request at once, before the run sends the request back decided.",
      ],
    },
  ],
  whenToUse: ["An agent's run has a step that must not happen without a person: a payment, a send, a deploy.", "You want people to read the plan before anything starts."],
  whenNotToUse: ["Every call needs an answer: ask once with a policy (Agent Policy) instead of a prompt per call.", "The agent only reads: show the calls (Tool Call Card) without a gate."],
};

export default meta;

export const flow: FlowSpec = {
  order: 8,
  domain: "agents",
  blocks: ["agent-plan", "tool-call-card", "approval-prompt"],
  states: ["approval", "loading", "ready", "done"],
  phone: true,
  steps: [
    { id: "plan", label: "Plan", hint: "Approve before it starts", caption: "The steps the agent intends to take, with Approve plan and Edit plan while nothing has started.", state: "approval", data: ["steps", "goal?"], callbacks: ["onApprovePlan()", "onEditPlan()"] },
    { id: "tool-call", label: "Tool call", hint: "Calls as they run", caption: "The plan folds to one line and each tool call lands as it starts, then settles with its time and outcome.", state: "loading", data: ["calls", "actors"], callbacks: ["onRetry(call)"] },
    { id: "approval", label: "Approval", hint: "Waits for you", caption: "The payment waits with its full payload; Approve lets the call run, Deny holds it and the run carries on without it.", state: "approval", data: ["approvals", "renderDetail?"], callbacks: ["onDecision(approval, decision)", "onEditRequest(approval)"] },
    { id: "run-continues", label: "Run continues", hint: "After your answer", caption: "The answer stays on the request, the released call runs and the plan checks off what is left.", state: "done", data: ["steps", "calls"], callbacks: [] },
  ],
};
